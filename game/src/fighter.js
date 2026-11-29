// fighter.js — one fighter: physics, states, moves, hitboxes.
// A fighter is a small state machine: idle / walk / jump / crouch /
// block / attack / hitstun / blockstun / ko / win / intro.

import { FIGHTERS, GRAVITY, GROUND_Y, MOVES } from './config.js';

export class Fighter {
  constructor(defId, x, facing) {
    const def = FIGHTERS[defId];
    this.defId = defId;
    this.def = def;
    this.name = def.name;
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 = faces right, -1 = faces left
    this.hp = 100;
    this.maxHp = 100;
    this.meter = 0;
    this.roundsWon = 0;
    this.state = 'intro';
    this.stateT = 0;
    this.attack = null; // active MOVES entry
    this.attackT = 0;
    this.hasHit = false;
    this.onGround = true;
    this.hitFlash = 0;
    this.walkCycle = 0;
    this.blockHeld = false;
    this.koFall = 0;
  }

  get width() { return this.def.width; }
  get height() { return this.def.height; }

  // Body box in world space (feet at y).
  bodyBox() {
    const h = this.state === 'crouch' || this.state === 'block' ? this.height * 0.72 : this.height;
    return { x: this.x - this.width / 2, y: this.y - h, w: this.width, h };
  }

  // Attack box while a move is in its active window, else null.
  attackBox() {
    if (this.state !== 'attack' || !this.attack) return null;
    const m = this.attack;
    const t = this.attackT;
    if (t < m.startup || t >= m.startup + m.active) return null;
    const front = this.x + this.facing * (this.width / 2);
    const x = this.facing === 1 ? front : front - m.range;
    const top = this.y - (m.name === 'sweep' ? 46 : m.height);
    return { x, y: top, w: m.range, h: m.height };
  }

  get busy() {
    return ['attack', 'hitstun', 'blockstun', 'ko', 'win', 'intro'].includes(this.state);
  }

  resetRound(x, facing) {
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0; this.vy = 0;
    this.hp = this.maxHp;
    this.meter = 0;
    this.facing = facing;
    this.state = 'intro';
    this.stateT = 0;
    this.attack = null;
    this.hasHit = false;
    this.hitFlash = 0;
    this.koFall = 0;
  }

  startAttack(moveName) {
    const m = MOVES[moveName];
    if (!m) return false;
    if (moveName === 'special' && this.meter < m.meterCost) return false;
    if (moveName === 'special') this.meter -= m.meterCost;
    this.attack = m;
    this.attackT = 0;
    this.hasHit = false;
    this.state = 'attack';
    this.stateT = 0;
    this.vx = 0;
    return true;
  }

  takeHit(move, fromX, blocked) {
    if (this.state === 'ko') return 0;
    const dmg = Math.round(move.damage * (this.defId === 'gromm' ? 1 : 1));
    if (blocked) {
      this.hp = Math.max(1, this.hp - move.chip);
      this.state = 'blockstun';
      this.stateT = 0;
      this.vx = (this.x < fromX ? -1 : 1) * 1.6;
      this.hitFlash = 3;
      this.meter = Math.min(100, this.meter + 3);
      return move.chip;
    }
    this.hp = Math.max(0, this.hp - dmg);
    this.vx = (this.x < fromX ? -1 : 1) * move.knockback;
    this.vy = move.name === 'sweep' ? -3.5 : 0;
    if (this.hp <= 0) {
      this.state = 'ko';
      this.stateT = 0;
      this.koFall = 0;
      this.vy = -5;
    } else {
      this.state = 'hitstun';
      this.stateT = 0;
      this.hitFlash = 6;
    }
    this.meter = Math.min(100, this.meter + 5);
    return dmg;
  }

  // One simulation step. input: {axis, jump, block, jab, heavy, sweep, special}
  // or null for a CPU-driven fighter (world fills it in). world supplies
  // the opponent for facing and the sound bank.
  update(inp, opponent, sounds) {
    this.stateT++;
    if (this.hitFlash > 0) this.hitFlash--;

    if (this.state === 'ko') {
      this.koFall = Math.min(1, this.koFall + 0.08);
      this.applyPhysics();
      return;
    }
    if (this.state === 'win' || this.state === 'intro') {
      this.applyPhysics();
      return;
    }

    if (this.state === 'attack') {
      this.attackT++;
      const m = this.attack;
      // Lunge forward during a special's active window.
      if (m.name === 'special' && this.attackT >= m.startup && this.attackT < m.startup + m.active) {
        this.vx = this.facing * 9;
      } else if (m.name === 'heavy' && this.attackT >= m.startup) {
        this.vx = this.facing * 1.6;
      }
      if (this.attackT >= m.startup + m.active + m.recovery) {
        this.state = 'idle';
        this.stateT = 0;
        this.attack = null;
        this.vx = 0;
      }
      this.applyPhysics();
      return;
    }

    if (this.state === 'hitstun' || this.state === 'blockstun') {
      const stun = this.state === 'hitstun' ? 16 : 9;
      if (this.stateT >= stun) {
        this.state = 'idle';
        this.stateT = 0;
        this.vx = 0;
      }
      this.applyPhysics();
      return;
    }

    // Free states: idle / walk / jump / crouch / block.
    if (opponent) this.facing = opponent.x >= this.x ? 1 : -1;

    if (!inp) { this.state = 'idle'; this.applyPhysics(); return; }

    this.blockHeld = !!inp.block;
    if (inp.block && this.onGround) {
      if (this.state !== 'block') { this.state = 'block'; this.stateT = 0; }
      this.vx = 0;
    } else if (inp.jump && this.onGround) {
      this.vy = -this.def.jumpV;
      this.onGround = false;
      this.state = 'jump';
      this.stateT = 0;
      if (sounds) sounds.jump();
    } else if (inp.axis !== 0 && this.onGround) {
      this.state = 'walk';
      this.vx = inp.axis * this.def.speed * this.def.speedMul;
      this.walkCycle += 0.22;
    } else if (!this.onGround) {
      this.state = 'jump';
    } else {
      this.state = 'idle';
      this.vx = 0;
    }

    if (this.onGround) {
      if (inp.jab) this.startAttack('jab');
      else if (inp.heavy) this.startAttack('heavy');
      else if (inp.sweep) this.startAttack('sweep');
      else if (inp.special) this.startAttack('special');
      if (this.state === 'attack' && sounds && this.attack) sounds[this.attack.sound]();
    }
    this.applyPhysics();
  }

  applyPhysics() {
    this.vy += GRAVITY;
    this.x += this.vx;
    this.y += this.vy;
    // Friction on the ground.
    if (this.onGround && this.state !== 'walk' && this.state !== 'attack') {
      this.vx *= 0.7;
      if (Math.abs(this.vx) < 0.1) this.vx = 0;
    }
    if (this.y >= GROUND_Y) {
      if (!this.onGround && this.vy > 6 && this.state !== 'ko') this.landFlag = true;
      this.y = GROUND_Y;
      this.vy = 0;
      this.onGround = true;
      if (this.state === 'jump') { this.state = 'idle'; this.stateT = 0; }
    } else {
      this.onGround = false;
    }
    // Arena walls.
    const minX = 70 + this.width / 2;
    const maxX = 1210 - this.width / 2;
    if (this.x < minX) { this.x = minX; this.vx = 0; }
    if (this.x > maxX) { this.x = maxX; this.vx = 0; }
  }
}
