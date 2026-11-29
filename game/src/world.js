// world.js — the match: phases, rounds, timer, hit resolution,
// particles, damage numbers, screen shake, hit-stop, and the CPU brain.

import { Fighter } from './fighter.js';
import { GROUND_Y, MOVES, ROUND_TIME_SEC, ROUNDS_TO_WIN, VIEW_W } from './config.js';
import { mulberry32, range } from './random.js';

export const PHASES = ['title', 'intro', 'fight', 'roundEnd', 'matchEnd'];

export class World {
  constructor(sounds) {
    this.sounds = sounds;
    this.rng = mulberry32(20261129);
    this.fighters = [new Fighter('pyra', 420, 1), new Fighter('gromm', 860, -1)];
    this.phase = 'title';
    this.phaseT = 0;
    this.round = 1;
    this.timerFrames = ROUND_TIME_SEC * 60;
    this.mode = '2p'; // '2p' or 'cpu'
    this.swapped = false;
    this.particles = [];
    this.floaters = [];
    this.embers = [];
    this.shake = 0;
    this.hitStop = 0;
    this.banner = null; // {text, sub, t, dur}
    this.winner = null; // Fighter
    this.roundWinner = null;
    this.frozen = false; // screenshots freeze the simulation
    this.time = 0;
    this.cpuThink = 0;
    this.cpuPlan = null;
    for (let i = 0; i < 42; i++) {
      this.embers.push({
        x: this.rng() * VIEW_W, y: this.rng() * 620,
        s: 1 + this.rng() * 2.6, v: 0.2 + this.rng() * 0.7,
        ph: this.rng() * 6.28, hue: 18 + this.rng() * 22,
      });
    }
  }

  get p1() { return this.fighters[0]; }
  get p2() { return this.fighters[1]; }

  startMatch(mode) {
    this.mode = mode;
    this.round = 1;
    this.fighters[0].roundsWon = 0;
    this.fighters[1].roundsWon = 0;
    this.winner = null;
    this.startRound();
  }

  startRound() {
    const [a, b] = this.fighters;
    a.resetRound(420, 1);
    b.resetRound(860, -1);
    this.timerFrames = ROUND_TIME_SEC * 60;
    this.phase = 'intro';
    this.phaseT = 0;
    this.roundWinner = null;
    this.particles = [];
    this.floaters = [];
    this.setBanner(`ROUND ${this.round}`, `${a.name}  vs  ${b.name}`, 70);
    if (this.sounds) this.sounds.bell();
  }

  setBanner(text, sub, dur) {
    this.banner = { text, sub: sub || '', t: 0, dur: dur || 70 };
  }

  swapFighters() {
    this.swapped = !this.swapped;
    const a = this.fighters[0];
    const b = this.fighters[1];
    this.fighters = [b, a];
  }

  spawnSparks(x, y, color, n, speed) {
    for (let i = 0; i < n; i++) {
      const ang = this.rng() * Math.PI * 2;
      const v = (speed || 5) * (0.4 + this.rng() * 0.8);
      this.particles.push({
        x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v - 1.5,
        life: 14 + this.rng() * 14, maxLife: 28, size: 2 + this.rng() * 3.5,
        color: color || '#ffd166', grav: 0.25,
      });
    }
  }

  spawnDust(x, y, n) {
    for (let i = 0; i < n; i++) {
      this.particles.push({
        x: x + (this.rng() - 0.5) * 40, y: y - this.rng() * 4,
        vx: (this.rng() - 0.5) * 2.4, vy: -0.4 - this.rng() * 1.2,
        life: 16 + this.rng() * 10, maxLife: 26, size: 3 + this.rng() * 4,
        color: '#b99a7a', grav: 0.08,
      });
    }
  }

  addFloater(x, y, text, color) {
    this.floaters.push({ x, y, text, color: color || '#fff', life: 42 });
  }

  // Resolve one attack box against the other fighter.
  resolveHits() {
    for (const att of this.fighters) {
      const box = att.attackBox();
      if (!box || att.hasHit) continue;
      const def = this.fighters.find((f) => f !== att);
      const bb = def.bodyBox();
      const overlap = box.x < bb.x + bb.w && box.x + box.w > bb.x &&
        box.y < bb.y + bb.h && box.y + box.h > bb.y;
      if (!overlap) continue;
      att.hasHit = true;
      const blocked = def.state === 'block' || def.state === 'blockstun';
      const dmg = def.takeHit(att.attack, att.x, blocked);
      const hitX = att.facing === 1 ? box.x + box.w : box.x;
      const hitY = box.y + box.h / 2;
      if (blocked) {
        this.spawnSparks(hitX, hitY, '#8fd0ff', 7, 3.5);
        if (this.sounds) this.sounds.block();
        this.addFloater(hitX, hitY - 26, 'BLOCK', '#8fd0ff');
        this.hitStop = 2;
      } else {
        this.spawnSparks(hitX, hitY, att.defId === 'pyra' ? '#ffb347' : '#9fe8c8', 16, 6);
        this.addFloater(hitX, hitY - 30, `-${dmg}`, '#ffe9b0');
        if (this.sounds) this.sounds[att.attack.sound]();
        this.hitStop = att.attack.hitStop;
        this.shake = Math.max(this.shake, att.attack.shake);
        att.meter = Math.min(100, att.meter + att.attack.meterGain);
        if (def.hp <= 0) this.onKnockout(att, def);
      }
    }
  }

  onKnockout(att, def) {
    this.shake = 16;
    this.hitStop = 10;
    this.spawnSparks(def.x, def.y - 70, '#ffffff', 30, 9);
    this.spawnSparks(def.x, def.y - 40, att.def.glow, 22, 7);
    if (this.sounds) this.sounds.ko();
  }

  endRound(winner) {
    this.roundWinner = winner;
    winner.roundsWon++;
    winner.state = 'win';
    winner.stateT = 0;
    this.phase = 'roundEnd';
    this.phaseT = 0;
    if (winner.roundsWon >= ROUNDS_TO_WIN) {
      this.winner = winner;
      this.setBanner(`${winner.name} WINS!`, 'Champion of the Emberfall Arena', 150);
    } else {
      this.setBanner('K.O.!', `${winner.name} takes round ${this.round}`, 120);
    }
  }

  // Simple CPU brain for P2: walk in, strike in range, block sometimes.
  cpuInput() {
    const me = this.p2;
    const foe = this.p1;
    const dist = Math.abs(foe.x - me.x);
    this.cpuThink--;
    if (this.cpuThink <= 0) {
      this.cpuThink = 10 + Math.floor(this.rng() * 14);
      const r = this.rng();
      const foeAttacking = foe.state === 'attack';
      if (foeAttacking && dist < 190 && r < 0.45) {
        this.cpuPlan = { block: true };
      } else if (dist > 150) {
        this.cpuPlan = { axis: foe.x > me.x ? 1 : -1 };
        if (r < 0.12) this.cpuPlan.jump = true;
      } else if (dist <= 150) {
        if (r < 0.4) this.cpuPlan = { jab: true };
        else if (r < 0.62) this.cpuPlan = { heavy: true };
        else if (r < 0.78) this.cpuPlan = { sweep: true };
        else if (me.meter >= 50 && r < 0.9) this.cpuPlan = { special: true };
        else this.cpuPlan = { axis: foe.x > me.x ? 1 : -1 };
      } else {
        this.cpuPlan = {};
      }
    }
    const p = this.cpuPlan || {};
    return {
      axis: p.axis || 0,
      jump: !!p.jump,
      block: !!p.block,
      jab: !!p.jab,
      heavy: !!p.heavy,
      sweep: !!p.sweep,
      special: !!p.special,
    };
  }

  update(input) {
    this.time++;
    this.phaseT++;
    if (this.banner) {
      this.banner.t++;
      if (this.banner.t > this.banner.dur) this.banner = null;
    }
    // Ambient embers always drift.
    for (const e of this.embers) {
      e.y -= e.v * 0.35;
      e.x += Math.sin(this.time / 90 + e.ph) * 0.3;
      if (e.y < -6) { e.y = 640; e.x = this.rng() * VIEW_W; }
    }
    if (this.frozen) return;

    if (this.hitStop > 0) {
      this.hitStop--;
      this.updateParticles();
      return;
    }
    if (this.shake > 0) this.shake *= 0.86;

    if (this.phase === 'title') {
      // Idle fighters pose on the title screen.
      for (const f of this.fighters) {
        f.state = 'idle';
        f.stateT++;
        f.walkCycle += 0.02;
      }
      this.updateParticles();
      return;
    }

    if (this.phase === 'intro') {
      if (this.phaseT > 90) {
        this.phase = 'fight';
        this.phaseT = 0;
        this.setBanner('FIGHT!', '', 40);
        for (const f of this.fighters) { f.state = 'idle'; f.stateT = 0; }
      }
      this.updateParticles();
      return;
    }

    if (this.phase === 'roundEnd') {
      for (const f of this.fighters) f.update(null, this.fighters.find((o) => o !== f), this.sounds);
      this.updateParticles();
      const wait = this.winner ? 200 : 150;
      if (this.phaseT > wait) {
        if (this.winner) {
          this.phase = 'matchEnd';
          this.phaseT = 0;
        } else {
          this.round++;
          this.startRound();
        }
      }
      return;
    }

    if (this.phase === 'matchEnd') {
      for (const f of this.fighters) {
        if (f.state !== 'win' && f.state !== 'ko') { f.state = f === this.winner ? 'win' : 'idle'; }
        f.update(null, this.fighters.find((o) => o !== f), this.sounds);
      }
      this.updateParticles();
      return;
    }

    // phase === 'fight'
    if (this.timerFrames > 0) this.timerFrames--;
    const inp1 = input ? input.playerInput(0) : null;
    const inp2 = this.mode === 'cpu' ? this.cpuInput() : (input ? input.playerInput(1) : null);
    this.p1.update(inp1, this.p2, this.sounds);
    this.p2.update(inp2, this.p1, this.sounds);
    this.separateBodies();
    this.resolveHits();
    this.updateParticles();

    // Landing dust.
    for (const f of this.fighters) {
      if (f.landFlag) { f.landFlag = false; this.spawnDust(f.x, GROUND_Y, 6); if (this.sounds) this.sounds.land(); }
    }

    const [a, b] = this.fighters;
    if (a.hp <= 0 && b.hp <= 0) this.endRound(a.hp >= b.hp ? a : b);
    else if (a.hp <= 0) this.endRound(b);
    else if (b.hp <= 0) this.endRound(a);
    else if (this.timerFrames <= 0) this.endRound(a.hp >= b.hp ? a : b);
  }

  separateBodies() {
    const [a, b] = this.fighters;
    const minDist = (a.width + b.width) / 2 - 6;
    const dx = b.x - a.x;
    if (Math.abs(dx) < minDist && a.y > GROUND_Y - 140 && b.y > GROUND_Y - 140) {
      const push = (minDist - Math.abs(dx)) / 2;
      const dir = dx >= 0 ? 1 : -1;
      a.x -= dir * push;
      b.x += dir * push;
    }
  }

  updateParticles() {
    for (const p of this.particles) {
      p.x += p.vx; p.y += p.vy; p.vy += p.grav; p.life--;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const f of this.floaters) { f.y -= 0.9; f.life--; }
    this.floaters = this.floaters.filter((f) => f.life > 0);
  }
}
