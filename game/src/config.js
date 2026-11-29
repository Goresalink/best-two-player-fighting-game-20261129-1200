// config.js — every tunable number of Emberfall Duel lives here.
// Two original fighters, four moves each with distinct reach and recovery.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 612;
export const GRAVITY = 0.9;
export const ROUND_TIME_SEC = 60;
export const ROUNDS_TO_WIN = 2;
export const FPS = 60;

export const MOVES = {
  jab: {
    name: 'jab', startup: 4, active: 3, recovery: 8,
    damage: 6, range: 82, height: 62, knockback: 3.2, hitstun: 13,
    meterGain: 7, chip: 1, hitStop: 4, shake: 3, sound: 'jab',
  },
  heavy: {
    name: 'heavy', startup: 9, active: 4, recovery: 18,
    damage: 12, range: 104, height: 70, knockback: 7, hitstun: 19,
    meterGain: 11, chip: 2, hitStop: 6, shake: 6, sound: 'heavy',
  },
  sweep: {
    name: 'sweep', startup: 12, active: 4, recovery: 22,
    damage: 10, range: 128, height: 40, knockback: 9, hitstun: 22,
    meterGain: 11, chip: 2, hitStop: 6, shake: 6, sound: 'sweep',
  },
  special: {
    name: 'special', startup: 14, active: 6, recovery: 28,
    damage: 22, range: 168, height: 84, knockback: 14, hitstun: 26,
    meterGain: 0, chip: 4, hitStop: 9, shake: 11, sound: 'special',
    meterCost: 50,
  },
};

export const FIGHTERS = {
  pyra: {
    id: 'pyra',
    name: 'PYRA',
    title: 'the Ember Fox',
    body: '#ff7a2f', dark: '#c94f12', light: '#ffb347', belly: '#ffe3b3',
    accent: '#ffcf3f', glow: '#ff9a3d',
    speed: 4.6, jumpV: 13.5, width: 56, height: 118, weight: 1.0,
    damageMul: 1.0, speedMul: 1.12,
    blurb: 'Fast paws, quick jabs. Her foxfire lunge crosses the arena in a blink.',
  },
  gromm: {
    id: 'gromm',
    name: 'GROMM',
    title: 'the Stone Badger',
    body: '#7d8ea6', dark: '#4d5d73', light: '#aebdd2', belly: '#c9d4e2',
    accent: '#8fe3c0', glow: '#9fb6d6',
    speed: 3.1, jumpV: 12.0, width: 72, height: 128, weight: 1.35,
    damageMul: 1.25, speedMul: 0.9,
    blurb: 'Slow, heavy, unmovable. His quake slam shakes the whole arena.',
  },
};

export const STAGE = {
  skyTop: '#1b1035',
  skyMid: '#57294e',
  skyLow: '#c65a3a',
  moon: '#ffe9b0',
  mountainFar: '#3a2350',
  mountainNear: '#241637',
  floorTop: '#5a3d2b',
  floorFront: '#2e1d16',
  floorEdge: '#8a5a34',
};
