// shots.js — scripted, frozen poses for the 3–4 screenshots.
// Each shot sets the world to one readable moment, then freezes the
// simulation so the browser render is stable. Only used with ?shot=N.

import { MOVES } from './config.js';

export function setupShot(world, n) {
  const [a, b] = world.fighters;
  world.frozen = true;
  if (n === 1) {
    // Title screen: both fighters posing under the logo, flanking
    // the menu so neither is hidden behind its buttons.
    world.phase = 'title';
    world.phaseT = 0;
    a.x = 290; a.y = 612; a.state = 'idle'; a.stateT = 0;
    b.x = 990; b.y = 612; b.state = 'idle'; b.stateT = 0;
    world.time = 40;
    return;
  }
  if (n === 2) {
    // Mid-fight: Pyra's jab connects, Gromm reels, sparks flying.
    world.phase = 'fight';
    world.phaseT = 120;
    world.round = 1;
    world.timerFrames = 43 * 60;
    a.x = 560; a.hp = 78; a.meter = 34; a.roundsWon = 0;
    b.x = 700; b.hp = 64; b.meter = 62; b.roundsWon = 0;
    a.startAttack('jab');
    a.attackT = MOVES.jab.startup + 1;
    b.state = 'hitstun'; b.stateT = 4; b.hitFlash = 6;
    world.spawnSparks(648, 520, '#ffb347', 18, 6);
    world.addFloater(648, 470, '-6', '#ffe9b0');
    world.time = 120;
    return;
  }
  if (n === 3) {
    // Special moment: Pyra's foxfire lunge, Gromm blocking, meter spent.
    world.phase = 'fight';
    world.phaseT = 200;
    world.round = 2;
    world.timerFrames = 31 * 60;
    a.x = 520; a.hp = 45; a.meter = 12; a.roundsWon = 1;
    b.x = 690; b.hp = 52; b.meter = 88; b.roundsWon = 0;
    a.meter = 62; // show the bar just after the spend
    a.startAttack('special');
    a.attackT = MOVES.special.startup + 2;
    b.state = 'block'; b.stateT = 10;
    world.spawnSparks(660, 520, '#ff9a3d', 24, 8);
    world.spawnSparks(660, 500, '#8fd0ff', 8, 4);
    world.time = 200;
    return;
  }
  // Shot 4: the round ends — K.O., Gromm down, Pyra victorious.
  world.phase = 'roundEnd';
  world.phaseT = 60;
  world.round = 1;
  world.timerFrames = 18 * 60;
  a.x = 560; a.hp = 38; a.meter = 71; a.roundsWon = 1;
  b.x = 760; b.hp = 0; b.meter = 40; b.roundsWon = 0;
  a.state = 'win'; a.stateT = 30;
  b.state = 'ko'; b.stateT = 40; b.koFall = 1;
  world.roundWinner = a;
  world.setBanner('K.O.!', 'PYRA takes round 1', 10000);
  world.banner.t = 20;
  world.spawnSparks(760, 540, '#ffffff', 20, 7);
  world.time = 300;
}
