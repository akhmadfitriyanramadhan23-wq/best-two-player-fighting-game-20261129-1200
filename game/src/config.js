// Ember & Gale — Duel of the Last Lanterns
// config.js — constants, keys and tuning for the whole game.
// One job: every number the rest of the game agrees on lives here.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const PANEL_X = 960; // side HUD panel starts here; the arena is 0..960
export const ARENA = { left: 36, right: 924, floorY: 556 };
export const GRAVITY = 2600; // px / s^2
export const JUMP_V = 880;
export const ROUND_TIME = 60; // seconds per round
export const ROUNDS_TO_WIN = 2; // best of 3
export const MAX_HP = 100;
export const MAX_METER = 100;
export const MAX_HYPE = 100;
export const PROJECTILE_COST = 8; // meter for a normal projectile
export const EX_COST = 50; // meter for an EX projectile (fires when meter >= 50)
export const BURST_COST = 100; // meter for Lantern Burst
export const BURST_TIME = 8; // seconds of burst
export const CHIP_RATE = 0.1; // blocked hits deal 10% as chip
export const FPS = 60;
export const DT = 1 / FPS;

// Seeded RNG (mulberry32) — deterministic staged scenes and tests.
export function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Keyboard map. P1 on the left hand, P2 on arrows + right hand.
export const KEYS = {
  p1: {
    left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
    jab: 'KeyF', heavy: 'KeyG', special: 'KeyH', dash: 'KeyV',
    throw: 'KeyB', burst: 'KeyC',
  },
  p2: {
    left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
    jab: 'Comma', heavy: 'Period', special: 'Slash', dash: 'ShiftRight',
    throw: 'KeyM', burst: 'KeyN',
  },
  pause: 'KeyP', restart: 'KeyR', menu: 'Escape', mute: 'Digit0',
};

// Moves every fighter shares, tuned per fighter in fighters.js.
// Times are frames at 60 fps. range is px in front of the fighter.
export const MOVE_TEMPLATE = {
  jab:       { startup: 5,  active: 3,  recovery: 8,  range: 54,  damage: 5,  kb: 70,  hitstop: 3, height: 'mid',  meter: 6 },
  forward:   { startup: 9,  active: 3,  recovery: 12, range: 78,  damage: 8,  kb: 130, hitstop: 4, height: 'mid',  meter: 8 },
  heavy:     { startup: 14, active: 4,  recovery: 19, range: 94,  damage: 13, kb: 280, hitstop: 6, height: 'mid',  meter: 11 },
  uppercut:  { startup: 8,  active: 5,  recovery: 17, range: 60,  damage: 11, kb: 120, hitstop: 5, height: 'high', meter: 10, launch: true },
  sweep:     { startup: 11, active: 4,  recovery: 17, range: 82,  damage: 8,  kb: 150, hitstop: 4, height: 'low',  meter: 8, knockdown: true },
  air:       { startup: 4,  active: 6,  recovery: 8,  range: 62,  damage: 7,  kb: 140, hitstop: 4, height: 'mid',  meter: 7 },
  throw:     { startup: 4,  active: 2,  recovery: 13, range: 46,  damage: 9,  kb: 220, hitstop: 5, height: 'throw', meter: 0, unblockable: true },
  projectile:{ startup: 12, active: 1,  recovery: 16, range: 0,   damage: 9,  kb: 90,  hitstop: 4, height: 'mid',  meter: 0 },
};

// Stage palettes: one tint per rival so the ladder feels like a journey.
export const STAGE_TINTS = [
  { sky: ['#2b1e4e', '#7a3b5e', '#e07a4f'], lantern: '#ffb347', name: 'Dusk Festival' },
  { sky: ['#14263e', '#1f4d5e', '#4fae8e'], lantern: '#7fe0c3', name: 'Tide Lanterns' },
  { sky: ['#33131f', '#6e2438', '#d95f43'], lantern: '#ff8a5c', name: 'Ember Night' },
  { sky: ['#1c1440', '#3d2a6e', '#8a5fd0'], lantern: '#c9a7ff', name: 'Storm Lanterns' },
  { sky: ['#0f1a2e', '#274060', '#c9a227'], lantern: '#ffd94d', name: 'Last Lantern' },
];

// Coin economy.
export const COINS = { roundWin: 50, perfect: 50, matchWin: 100 };

// Shop catalogue (ladder.js owns the state; prices live here).
export const SHOP_ITEMS = [
  { id: 'damage', name: 'Ember Training', desc: '+8% damage, all moves', cost: 120, max: 3 },
  { id: 'speed', name: 'Gale Footwork', desc: '+10% walk speed', cost: 100, max: 3 },
  { id: 'hp', name: 'Lantern Vitality', desc: '+20 max HP', cost: 100, max: 3 },
  { id: 'meter', name: 'Spark Focus', desc: '+25% meter gain', cost: 140, max: 3 },
  { id: 'continue', name: 'Extra Continue', desc: 'Keep coins if you lose the match', cost: 80, max: 1 },
];
