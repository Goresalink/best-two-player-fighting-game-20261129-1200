// render.js — every pixel of Emberfall Duel, drawn with the Canvas 2D
// API. Fighters are procedural vector art: no image assets, no fonts
// loaded over the network (system fonts only).

import { GROUND_Y, STAGE, VIEW_H, VIEW_W } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, back) {
  ctx.fillStyle = back || 'rgba(0,0,0,0.55)';
  rr(ctx, x, y, w, h, h / 2); ctx.fill();
  const fw = Math.max(0, Math.min(1, frac)) * (w - 4);
  if (fw > 0) {
    ctx.fillStyle = fill;
    rr(ctx, x + 2, y + 2, fw, h - 4, (h - 4) / 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.5;
  rr(ctx, x, y, w, h, h / 2); ctx.stroke();
}

export class Renderer {
  draw(ctx, world, mouse) {
    ctx.save();
    if (world.shake > 0.4) {
      ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
    }
    this.drawSky(ctx, world);
    this.drawArena(ctx, world);
    this.drawEmbers(ctx, world);
    if (world.phase === 'title') this.drawTitle(ctx, world);
    for (const f of world.fighters) this.drawFighter(ctx, f, world.time);
    this.drawParticles(ctx, world);
    this.drawFloaters(ctx, world);
    ctx.restore();
    if (world.phase !== 'title') this.drawHUD(ctx, world);
    this.drawBanner(ctx, world);
    if (world.phase === 'title') this.drawTitleMenu(ctx, world, mouse);
    if (world.phase === 'matchEnd') this.drawMatchEnd(ctx, world);
    if (world.phase === 'fight' || world.phase === 'roundEnd') this.drawTouchButtons(ctx, world);
  }

  drawSky(ctx, world) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, STAGE.skyTop);
    g.addColorStop(0.45, STAGE.skyMid);
    g.addColorStop(0.78, STAGE.skyLow);
    g.addColorStop(1, '#2e1d16');
    ctx.fillStyle = g;
    ctx.fillRect(-20, -20, VIEW_W + 40, VIEW_H + 40);
    // Moon with a soft halo — low on the right, clear of the HUD bars.
    const mx = 1170, my = 215;
    const halo = ctx.createRadialGradient(mx, my, 10, mx, my, 100);
    halo.addColorStop(0, 'rgba(255,233,176,0.5)');
    halo.addColorStop(1, 'rgba(255,233,176,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(mx - 110, my - 110, 220, 220);
    ctx.fillStyle = STAGE.moon;
    ctx.beginPath(); ctx.arc(mx, my, 46, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(214,164,90,0.5)';
    ctx.beginPath(); ctx.arc(mx - 14, my - 7, 8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(mx + 12, my + 14, 11, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(mx + 19, my - 16, 5, 0, Math.PI * 2); ctx.fill();
    // Distant mountains, two layers.
    ctx.fillStyle = STAGE.mountainFar;
    ctx.beginPath();
    ctx.moveTo(-20, 560);
    ctx.lineTo(180, 380); ctx.lineTo(330, 500); ctx.lineTo(520, 350);
    ctx.lineTo(700, 520); ctx.lineTo(900, 400); ctx.lineTo(1080, 540);
    ctx.lineTo(1300, 430); ctx.lineTo(1300, 560); ctx.closePath(); ctx.fill();
    ctx.fillStyle = STAGE.mountainNear;
    ctx.beginPath();
    ctx.moveTo(-20, 600);
    ctx.lineTo(140, 470); ctx.lineTo(300, 580); ctx.lineTo(480, 460);
    ctx.lineTo(660, 590); ctx.lineTo(860, 480); ctx.lineTo(1040, 590);
    ctx.lineTo(1300, 500); ctx.lineTo(1300, 620); ctx.closePath(); ctx.fill();
    // Stars.
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 40; i++) {
      const sx = (i * 173 + 41) % VIEW_W;
      const sy = (i * 97 + 13) % 260;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(world.time / 50 + i));
      ctx.globalAlpha = tw * 0.8;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  drawArena(ctx) {
    // Floating stone platform.
    ctx.fillStyle = STAGE.floorTop;
    ctx.beginPath();
    ctx.moveTo(60, GROUND_Y);
    ctx.lineTo(1220, GROUND_Y);
    ctx.lineTo(1180, GROUND_Y + 46);
    ctx.lineTo(100, GROUND_Y + 46);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = STAGE.floorFront;
    ctx.beginPath();
    ctx.moveTo(100, GROUND_Y + 46);
    ctx.lineTo(1180, GROUND_Y + 46);
    ctx.lineTo(1140, GROUND_Y + 96);
    ctx.lineTo(140, GROUND_Y + 96);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = STAGE.floorEdge;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(60, GROUND_Y); ctx.lineTo(1220, GROUND_Y); ctx.stroke();
    // Glowing runes along the platform edge.
    ctx.fillStyle = 'rgba(255,170,80,0.85)';
    for (let x = 120; x <= 1160; x += 104) {
      ctx.save();
      ctx.translate(x, GROUND_Y + 18);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-5, -5, 10, 10);
      ctx.restore();
    }
    // Torches at both ends.
    for (const tx of [96, 1184]) {
      ctx.fillStyle = '#3a2a1c';
      ctx.fillRect(tx - 4, GROUND_Y - 64, 8, 64);
      const flick = Math.sin(Date.now() / 90 + tx) * 3;
      const fg = ctx.createRadialGradient(tx, GROUND_Y - 74, 2, tx, GROUND_Y - 74, 26);
      fg.addColorStop(0, 'rgba(255,210,110,0.95)');
      fg.addColorStop(0.5, 'rgba(255,120,40,0.55)');
      fg.addColorStop(1, 'rgba(255,120,40,0)');
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.arc(tx, GROUND_Y - 74 + flick * 0.4, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffcf6e';
      ctx.beginPath();
      ctx.ellipse(tx, GROUND_Y - 74, 7 + flick * 0.3, 13, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawEmbers(ctx, world) {
    for (const e of world.embers) {
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(world.time / 40 + e.ph));
      ctx.globalAlpha = tw;
      ctx.fillStyle = `hsl(${e.hue}, 95%, 62%)`;
      ctx.beginPath(); ctx.arc(e.x, e.y, e.s, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // ---- Fighters -------------------------------------------------------
  drawFighter(ctx, f, time) {
    const d = f.def;
    const bob = f.state === 'idle' ? Math.sin(time / 22 + (f.facing === 1 ? 0 : 2)) * 2 : 0;
    const flash = f.hitFlash > 0;
    ctx.save();
    ctx.translate(f.x, f.y + bob);
    if (f.state === 'ko') {
      ctx.rotate(f.facing * 0.12 * f.koFall + f.facing * (Math.PI / 2 - 0.12) * f.koFall * 0.9);
      ctx.translate(0, -6);
    } else {
      ctx.scale(f.facing, 1);
    }
    const crouch = (f.state === 'crouch' || f.state === 'block') ? 0.78 : 1;
    ctx.scale(1, crouch);
    const body = d.body;
    const dark = d.dark;
    const light = d.light;
    const W = f.width, H = f.height;
    const legSwing = f.state === 'walk' ? Math.sin(f.walkCycle) * 12 : 0;
    const lean = f.state === 'hitstun' ? -0.22 : f.state === 'attack' && f.attack ? 0.14 : 0;
    ctx.rotate(lean);

    // Tail (Pyra's flame tail / Gromm's stubby tail).
    if (f.defId === 'pyra') {
      const wag = Math.sin(time / 9) * 6;
      ctx.fillStyle = flash ? '#fff' : d.accent;
      ctx.beginPath();
      ctx.moveTo(-W / 2 + 4, -H * 0.45);
      ctx.quadraticCurveTo(-W / 2 - 34, -H * 0.55 + wag, -W / 2 - 46, -H * 0.28 + wag);
      ctx.quadraticCurveTo(-W / 2 - 22, -H * 0.18, -W / 2 + 2, -H * 0.3);
      ctx.closePath(); ctx.fill();
    }

    // Legs.
    ctx.strokeStyle = dark;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -H * 0.42);
    ctx.lineTo(-10 + legSwing, -2);
    ctx.moveTo(8, -H * 0.42);
    ctx.lineTo(12 - legSwing, -2);
    ctx.stroke();

    // Sweep leg extended.
    if (f.state === 'attack' && f.attack && f.attack.name === 'sweep') {
      ctx.strokeStyle = body;
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(0, -H * 0.42);
      ctx.lineTo(58, -8);
      ctx.stroke();
    }

    // Torso.
    const tg = ctx.createLinearGradient(0, -H, 0, -H * 0.35);
    tg.addColorStop(0, light);
    tg.addColorStop(0.55, body);
    tg.addColorStop(1, dark);
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.ellipse(0, -H * 0.62, W / 2, H * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
    // Belly patch.
    ctx.fillStyle = flash ? '#fff' : d.belly;
    ctx.beginPath();
    ctx.ellipse(6, -H * 0.55, W * 0.26, H * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Head.
    const hy = -H * 0.92;
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.arc(4, hy, 24, 0, Math.PI * 2); ctx.fill();
    if (f.defId === 'pyra') {
      // Fox ears.
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.moveTo(-12, hy - 14); ctx.lineTo(-20, hy - 42); ctx.lineTo(-2, hy - 24); ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(10, hy - 18); ctx.lineTo(16, hy - 44); ctx.lineTo(26, hy - 20); ctx.closePath(); ctx.fill();
      ctx.fillStyle = d.accent;
      ctx.beginPath();
      ctx.moveTo(-13, hy - 18); ctx.lineTo(-18, hy - 34); ctx.lineTo(-6, hy - 23); ctx.closePath(); ctx.fill();
      // Snout.
      ctx.fillStyle = d.belly;
      ctx.beginPath();
      ctx.moveTo(16, hy + 2); ctx.lineTo(38, hy + 8); ctx.lineTo(16, hy + 14); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#1d1210';
      ctx.beginPath(); ctx.arc(36, hy + 8, 3.5, 0, Math.PI * 2); ctx.fill();
    } else {
      // Golem horns + brow.
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.moveTo(-14, hy - 14); ctx.lineTo(-24, hy - 34); ctx.lineTo(-6, hy - 20); ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(14, hy - 16); ctx.lineTo(22, hy - 36); ctx.lineTo(26, hy - 16); ctx.closePath(); ctx.fill();
      ctx.fillStyle = d.accent;
      ctx.beginPath(); ctx.moveTo(-16, hy - 10); ctx.lineTo(22, hy - 12); ctx.lineTo(20, hy - 2); ctx.lineTo(-14, hy - 1); ctx.closePath(); ctx.fill();
      // Stone cracks.
      ctx.strokeStyle = 'rgba(30,40,55,0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-14, hy + 12); ctx.lineTo(-6, hy + 20); ctx.lineTo(-12, hy + 28); ctx.stroke();
    }
    // Eye.
    ctx.fillStyle = f.state === 'ko' ? '#555' : '#fff';
    ctx.beginPath(); ctx.arc(12, hy - 4, 5, 0, Math.PI * 2); ctx.fill();
    if (f.state !== 'ko') {
      ctx.fillStyle = '#1d1210';
      ctx.beginPath(); ctx.arc(14, hy - 4, 2.4, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.strokeStyle = '#1d1210';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(8, hy - 8); ctx.lineTo(16, hy); ctx.moveTo(16, hy - 8); ctx.lineTo(8, hy); ctx.stroke();
    }

    // Arms — pose depends on state.
    const armColor = body;
    ctx.strokeStyle = armColor;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    if (f.state === 'block' || f.state === 'blockstun') {
      ctx.beginPath();
      ctx.moveTo(-2, -H * 0.72); ctx.lineTo(26, -H * 0.6);
      ctx.moveTo(4, -H * 0.66); ctx.lineTo(28, -H * 0.78);
      ctx.stroke();
      // Block shield shimmer.
      ctx.strokeStyle = 'rgba(143,208,255,0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(34, -H * 0.68, 26, -1.2, 1.2); ctx.stroke();
    } else if (f.state === 'attack' && f.attack) {
      const m = f.attack;
      const ext = m.name === 'jab' ? 46 : m.name === 'heavy' ? 58 : m.name === 'special' ? 66 : 30;
      const ay = m.name === 'sweep' ? -H * 0.4 : -H * 0.72;
      ctx.beginPath();
      ctx.moveTo(4, -H * 0.7); ctx.lineTo(8 + ext, ay);
      ctx.stroke();
      // Fist.
      ctx.fillStyle = flash ? '#fff' : light;
      ctx.beginPath(); ctx.arc(10 + ext, ay, m.name === 'heavy' || m.name === 'special' ? 12 : 9, 0, Math.PI * 2); ctx.fill();
      if (m.name === 'special') {
        const ag = ctx.createRadialGradient(10 + ext, ay, 2, 10 + ext, ay, 34);
        ag.addColorStop(0, d.glow);
        ag.addColorStop(1, 'rgba(255,120,40,0)');
        ctx.fillStyle = ag;
        ctx.beginPath(); ctx.arc(10 + ext, ay, 34, 0, Math.PI * 2); ctx.fill();
      }
      // Rear arm.
      ctx.beginPath();
      ctx.moveTo(-2, -H * 0.68); ctx.lineTo(-16, -H * 0.5);
      ctx.stroke();
    } else if (f.state === 'win') {
      const wave = Math.sin(time / 8) * 6;
      ctx.beginPath();
      ctx.moveTo(4, -H * 0.7); ctx.lineTo(18, -H * 1.08 + wave);
      ctx.moveTo(-2, -H * 0.68); ctx.lineTo(-18, -H * 0.52);
      ctx.stroke();
    } else {
      const swing = f.state === 'walk' ? Math.sin(f.walkCycle) * 8 : Math.sin(time / 22) * 2;
      ctx.beginPath();
      ctx.moveTo(4, -H * 0.7); ctx.lineTo(14 + swing, -H * 0.45);
      ctx.moveTo(-2, -H * 0.68); ctx.lineTo(-12 - swing, -H * 0.46);
      ctx.stroke();
    }

    // Special aura.
    if (f.state === 'attack' && f.attack && f.attack.name === 'special') {
      ctx.globalAlpha = 0.35 + 0.2 * Math.sin(time / 3);
      ctx.fillStyle = d.glow;
      ctx.beginPath(); ctx.ellipse(0, -H * 0.55, W * 0.85, H * 0.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    // Hit flash: a white veil over the fighter, not a full recolor,
    // so a frozen screenshot still reads as the same character.
    if (flash) {
      ctx.globalAlpha = 0.4;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(0, -H * 0.55, W * 0.62, H * 0.58, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    // Name tag under the fighter (only during fight).
    if (f.hp > 0) {
      ctx.save();
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillText(f.name, f.x + 1, f.y + 22);
      ctx.fillStyle = '#ffe9b0';
      ctx.fillText(f.name, f.x, f.y + 21);
      ctx.restore();
    }
  }

  drawParticles(ctx, world) {
    for (const p of world.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawFloaters(ctx, world) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 22px system-ui, sans-serif';
    for (const f of world.floaters) {
      ctx.globalAlpha = Math.min(1, f.life / 20);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  drawHUD(ctx, world) {
    const [a, b] = world.fighters;
    // Health bars.
    bar(ctx, 40, 26, 480, 26, a.hp / a.maxHp, a.hp > 30 ? '#ff5a3c' : '#ff2e1f');
    bar(ctx, 760, 26, 480, 26, b.hp / b.maxHp, b.hp > 30 ? '#4dd7ff' : '#ff2e1f');
    // Names + round pips.
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText(`${a.name} — ${a.def.title}`, 42, 78);
    ctx.textAlign = 'right';
    ctx.fillText(`${b.def.title} — ${b.name}`, 1238, 78);
    for (let i = 0; i < 2; i++) {
      ctx.fillStyle = i < a.roundsWon ? '#ffd166' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(58 + i * 22, 96, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = i < b.roundsWon ? '#ffd166' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(1222 - i * 22, 96, 7, 0, Math.PI * 2); ctx.fill();
    }
    // Timer.
    const secs = Math.max(0, Math.ceil(world.timerFrames / 60));
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    rr(ctx, 596, 18, 88, 52, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2;
    rr(ctx, 596, 18, 88, 52, 10); ctx.stroke();
    ctx.fillStyle = secs <= 10 ? '#ff5a3c' : '#fff';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(secs), 640, 56);
    // Meter bars.
    ctx.textAlign = 'left';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.fillText('METER', 42, 116);
    ctx.textAlign = 'right';
    ctx.fillText('METER', 1238, 116);
    bar(ctx, 40, 122, 300, 12, a.meter / 100, '#ffb347');
    bar(ctx, 940, 122, 300, 12, b.meter / 100, '#ffb347');
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillStyle = '#ffe9b0';
    ctx.textAlign = 'left';
    if (a.meter >= 50) ctx.fillText('SPECIAL READY — press T', 40, 150);
    ctx.textAlign = 'right';
    if (b.meter >= 50) ctx.fillText('SPECIAL READY — press M', 1240, 150);
    // Round label.
    ctx.textAlign = 'center';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,233,176,0.85)';
    ctx.fillText(`ROUND ${world.round}  ·  FIRST TO ${2}`, 640, 96);
  }

  drawBanner(ctx, world) {
    const bn = world.banner;
    if (!bn) return;
    const a = bn.t < 8 ? bn.t / 8 : bn.t > bn.dur - 10 ? Math.max(0, (bn.dur - bn.t) / 10) : 1;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    const scale = bn.text === 'FIGHT!' || bn.text === 'K.O.!' ? 1.25 : 1;
    ctx.font = `900 ${Math.round(72 * scale)}px system-ui, sans-serif`;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillText(bn.text, 642, 304);
    const grad = ctx.createLinearGradient(0, 250, 0, 310);
    grad.addColorStop(0, '#ffe9b0');
    grad.addColorStop(1, '#ff7a2f');
    ctx.fillStyle = grad;
    ctx.fillText(bn.text, 640, 300);
    if (bn.sub) {
      ctx.font = 'bold 22px system-ui, sans-serif';
      ctx.fillStyle = '#fff';
      ctx.fillText(bn.sub, 640, 342);
    }
    ctx.restore();
  }

  drawTitle(ctx, world) {
    // Big logo + versus splash behind the menu.
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = '900 84px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillText('EMBERFALL', 642, 172);
    const grad = ctx.createLinearGradient(0, 110, 0, 175);
    grad.addColorStop(0, '#ffe9b0');
    grad.addColorStop(0.5, '#ff9a3d');
    grad.addColorStop(1, '#ff5a3c');
    ctx.fillStyle = grad;
    ctx.fillText('EMBERFALL', 640, 170);
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('D U E L', 640, 222);
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText('Two fighters. One arena. First to two rounds takes the night.', 640, 256);
    ctx.restore();
  }

  drawTitleMenu(ctx, world, mouse) {
    const buttons = [
      { id: '2p', label: '2 PLAYERS — same keyboard', y: 300, w: 420 },
      { id: 'cpu', label: 'VS CPU — fight Gromm alone', y: 360, w: 420 },
      { id: 'swap', label: world.swapped ? 'Fighters: Gromm (P1) vs Pyra (P2)' : 'Fighters: Pyra (P1) vs Gromm (P2) — click to swap', y: 420, w: 520 },
    ];
    ctx.save();
    ctx.textAlign = 'center';
    for (const b of buttons) {
      const x = 640 - b.w / 2;
      const hover = mouse && mouse.x >= x && mouse.x <= x + b.w && mouse.y >= b.y && mouse.y <= b.y + 44;
      ctx.fillStyle = hover ? 'rgba(255,150,60,0.95)' : 'rgba(20,12,28,0.85)';
      rr(ctx, x, b.y, b.w, 44, 10); ctx.fill();
      ctx.strokeStyle = hover ? '#ffe9b0' : 'rgba(255,255,255,0.4)';
      ctx.lineWidth = 2;
      rr(ctx, x, b.y, b.w, 44, 10); ctx.stroke();
      ctx.fillStyle = hover ? '#1d1210' : '#fff';
      ctx.font = 'bold 17px system-ui, sans-serif';
      ctx.fillText(b.label, 640, b.y + 28);
    }
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,233,176,0.9)';
    ctx.fillText('P1: A/D move · W jump · S block · F jab · G heavy · H sweep · T special', 640, 500);
    ctx.fillText('P2: ←/→ move · ↑ jump · ↓ block · , jab · . heavy · / sweep · M special', 640, 524);
    ctx.fillText('Mouse: click the on-screen attack buttons during a fight · P pause · U mute', 640, 548);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('An original game — art, fighters and sounds made for this bounty.', 640, 586);
    ctx.restore();
  }

  drawMatchEnd(ctx, world) {
    ctx.save();
    ctx.fillStyle = 'rgba(10,6,18,0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.font = '900 64px system-ui, sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.fillText(`${world.winner ? world.winner.name : 'DRAW'} WINS THE DUEL`, 640, 300);
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = '#fff';
    const [a, b] = world.fighters;
    ctx.fillText(`${a.name} ${a.roundsWon}  —  ${b.roundsWon} ${b.name}`, 640, 348);
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText('Press R to rematch, or Enter for the title screen.', 640, 396);
    ctx.restore();
  }

  drawTouchButtons(ctx, world) {
    // On-screen attack buttons for mouse play, bottom corners.
    const defs = [
      { x: 30, label: 'JAB', move: 'jab', p: 0 },
      { x: 110, label: 'HEAVY', move: 'heavy', p: 0 },
      { x: 190, label: 'SWEEP', move: 'sweep', p: 0 },
      { x: 270, label: 'SPECIAL', move: 'special', p: 0 },
      { x: 930, label: 'SPECIAL', move: 'special', p: 1 },
      { x: 1010, label: 'SWEEP', move: 'sweep', p: 1 },
      { x: 1090, label: 'HEAVY', move: 'heavy', p: 1 },
      { x: 1170, label: 'JAB', move: 'jab', p: 1 },
    ];
    ctx.save();
    ctx.textAlign = 'center';
    for (const d of defs) {
      const f = world.fighters[d.p];
      const ready = d.move !== 'special' || f.meter >= 50;
      ctx.fillStyle = ready ? 'rgba(20,12,28,0.8)' : 'rgba(20,12,28,0.4)';
      rr(ctx, d.x, 668, 72, 34, 8); ctx.fill();
      ctx.strokeStyle = ready ? 'rgba(255,233,176,0.6)' : 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 1.5;
      rr(ctx, d.x, 668, 72, 34, 8); ctx.stroke();
      ctx.fillStyle = ready ? '#ffe9b0' : 'rgba(255,255,255,0.4)';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.fillText(d.label, d.x + 36, 690);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('P1', 66, 660);
    ctx.fillText('P2', 1214, 660);
    ctx.restore();
  }
}
