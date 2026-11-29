// main.js — boot, fixed-timestep loop, menus, mouse buttons.
// The only file index.html loads; it wires input, world and renderer.

import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { Renderer } from './render.js';
import { setupShot } from './shots.js';
import { World } from './world.js';
import { VIEW_H, VIEW_W } from './config.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

window.addEventListener('error', (e) => {
  window.__gameError = String(e.message || e.error || 'unknown error');
  document.title = `ERR: ${window.__gameError}`;
});

const sounds = new SoundBank();
const input = new Input();
input.attach(canvas);
const world = new World(sounds);
const renderer = new Renderer();
window.__world = world;

let paused = false;
let shotMode = 0;

function unlockAudio() { sounds.unlock(); }
window.addEventListener('keydown', unlockAudio, { once: true });
window.addEventListener('pointerdown', unlockAudio, { once: true });

// On-screen attack buttons, mirrored from render.js drawTouchButtons.
const TOUCH_BUTTONS = [
  { x: 30, y: 668, w: 72, h: 34, move: 'jab', p: 0 },
  { x: 110, y: 668, w: 72, h: 34, move: 'heavy', p: 0 },
  { x: 190, y: 668, w: 72, h: 34, move: 'sweep', p: 0 },
  { x: 270, y: 668, w: 72, h: 34, move: 'special', p: 0 },
  { x: 930, y: 668, w: 72, h: 34, move: 'special', p: 1 },
  { x: 1010, y: 668, w: 72, h: 34, move: 'sweep', p: 1 },
  { x: 1090, y: 668, w: 72, h: 34, move: 'heavy', p: 1 },
  { x: 1170, y: 668, w: 72, h: 34, move: 'jab', p: 1 },
];

const TITLE_BUTTONS = [
  { id: '2p', x: 640 - 210, y: 300, w: 420, h: 44 },
  { id: 'cpu', x: 640 - 210, y: 360, w: 420, h: 44 },
  { id: 'swap', x: 640 - 260, y: 420, w: 520, h: 44 },
];

function pointIn(r, x, y) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function handleClick() {
  if (!input.clicked) return;
  const x = input.mouseX;
  const y = input.mouseY;
  if (world.phase === 'title') {
    for (const b of TITLE_BUTTONS) {
      if (!pointIn(b, x, y)) continue;
      if (b.id === '2p') { sounds.ui(); world.startMatch('2p'); }
      else if (b.id === 'cpu') { sounds.ui(); world.startMatch('cpu'); }
      else if (b.id === 'swap') { sounds.ui(); world.swapFighters(); }
      return;
    }
    return;
  }
  if (world.phase === 'fight') {
    for (const b of TOUCH_BUTTONS) {
      if (!pointIn(b, x, y)) continue;
      const f = world.fighters[b.p];
      if (!f.busy && f.onGround) {
        if (f.startAttack(b.move) && sounds) sounds[f.attack.sound]();
      }
      return;
    }
  }
}

function handleKeys() {
  if (input.wasPressed('KeyP') && world.phase !== 'title') paused = !paused;
  if (input.wasPressed('KeyU')) { sounds.muted = !sounds.muted; }
  if (world.phase === 'title') {
    if (input.wasPressed('Enter')) { sounds.ui(); world.startMatch('2p'); }
    else if (input.wasPressed('KeyC')) { sounds.ui(); world.startMatch('cpu'); }
    else if (input.wasPressed('KeyX')) { sounds.ui(); world.swapFighters(); }
  } else if (world.phase === 'matchEnd') {
    if (input.wasPressed('KeyR')) { sounds.ui(); world.startMatch(world.mode); }
    else if (input.wasPressed('Enter')) {
      world.phase = 'title';
      world.phaseT = 0;
      world.winner = null;
      world.fighters[0].roundsWon = 0;
      world.fighters[1].roundsWon = 0;
    }
  }
}

// Scripted screenshot mode: ?shot=1..4 freezes one staged moment.
const params = new URLSearchParams(window.location.search);
const shot = Number(params.get('shot') || 0);
if (shot >= 1 && shot <= 4) {
  shotMode = shot;
  setupShot(world, shot);
  window.__shotReady = true;
}

let last = performance.now();
let acc = 0;
const STEP = 1000 / 60;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(100, now - last);
  last = now;
  handleKeys();
  handleClick();
  if (shotMode) {
    renderer.draw(ctx, world, input);
    input.endFrame();
    return;
  }
  if (!paused) {
    acc += dt;
    let steps = 0;
    while (acc >= STEP && steps < 5) {
      world.update(input);
      sounds.musicTick(STEP / 1000);
      acc -= STEP;
      steps++;
    }
    if (steps === 5) acc = 0;
  }
  renderer.draw(ctx, world, input);
  if (paused) {
    ctx.save();
    ctx.fillStyle = 'rgba(10,6,18,0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#ffe9b0';
    ctx.font = '900 56px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2);
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('Press P to resume', VIEW_W / 2, VIEW_H / 2 + 40);
    ctx.restore();
  }
  input.endFrame();
}

requestAnimationFrame(frame);
