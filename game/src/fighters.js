// fighters.js — fighter definitions: silhouettes, colours, moves and stats.
// One job: who each fighter is. combat.js owns how they fight.
import { MAX_HP, MOVE_TEMPLATE } from './config.js';

// Merge a fighter's per-move overrides onto the shared template.
function moves(over) {
  const out = {};
  for (const k of Object.keys(MOVE_TEMPLATE)) out[k] = { ...MOVE_TEMPLATE[k], ...(over[k] || {}) };
  return out;
}

export const FIGHTERS = {
  ember: {
    id: 'ember', name: 'Ember', title: 'Fire Brawler',
    tagline: 'The last spark of the old forge.',
    color: '#ff7a2f', dark: '#c23a12', light: '#ffc46b', accent: '#ff3d00',
    width: 52, height: 118, speed: 250, hp: MAX_HP, weight: 1.0,
    jumpV: 860, reach: 1.0, damageMul: 1.12, speedMul: 0.94,
    projectile: { color: '#ff9a3d', radius: 13, speed: 430, name: 'Fireball' },
    bark: ['Feel the forge!', 'Burn bright, little gale.', 'The lanterns cheer for me.'],
    moves: moves({
      heavy: { damage: 15, range: 98, startup: 15, recovery: 20 },
      jab: { damage: 6 },
      projectile: { damage: 10 },
    }),
  },
  gale: {
    id: 'gale', name: 'Gale', title: 'Wind Duelist',
    tagline: 'She never stands still long enough to hit.',
    color: '#2fd6c8', dark: '#0e7d74', light: '#a5f2e8', accent: '#00e5ff',
    width: 44, height: 122, speed: 320, hp: MAX_HP, weight: 0.9,
    jumpV: 920, reach: 0.95, damageMul: 0.94, speedMul: 1.12,
    projectile: { color: '#7df0ff', radius: 10, speed: 560, name: 'Wind Blade' },
    bark: ['Too slow!', 'Catch the wind if you can.', 'The festival is mine tonight.'],
    moves: moves({
      jab: { startup: 4, recovery: 6, damage: 5, range: 56 },
      forward: { startup: 7, recovery: 10, range: 82, damage: 8 },
      heavy: { damage: 11, range: 88, startup: 12, recovery: 16 },
      projectile: { damage: 8, startup: 10, recovery: 13 },
    }),
  },
  pip: {
    id: 'pip', name: 'Pip Thornwhistle', title: 'Bramble Grappler',
    tagline: 'Slow, patient, and far longer than he looks.',
    color: '#7bc043', dark: '#3f6d1e', light: '#c8f09a', accent: '#a4e34a',
    width: 56, height: 112, speed: 200, hp: MAX_HP, weight: 1.15,
    jumpV: 780, reach: 1.35, damageMul: 1.05, speedMul: 0.85,
    projectile: { color: '#b8e986', radius: 11, speed: 380, name: 'Thorn Shot' },
    bark: ['Come closer. Closer still.', 'The brambles remember every step.'],
    moves: moves({
      jab: { range: 74, damage: 5 }, forward: { range: 104, damage: 8 },
      heavy: { range: 128, damage: 13, startup: 17 }, sweep: { range: 108 },
      throw: { range: 58, damage: 11 },
    }),
  },
  mirelle: {
    id: 'mirelle', name: 'Mirelle Tidecall', title: 'Tide Dancer',
    tagline: 'In, out, gone — the tide never stays.',
    color: '#4d8dff', dark: '#1e4fb0', light: '#a9c8ff', accent: '#6fb1ff',
    width: 44, height: 120, speed: 340, hp: MAX_HP, weight: 0.88,
    jumpV: 940, reach: 0.95, damageMul: 0.95, speedMul: 1.18,
    projectile: { color: '#8fc4ff', radius: 10, speed: 540, name: 'Tide Bolt' },
    bark: ['The tide takes what it wants.', 'You cannot hit the sea.'],
    moves: moves({
      jab: { startup: 4, recovery: 6, range: 56 }, forward: { startup: 7, recovery: 9 },
      heavy: { damage: 10, startup: 12 }, sweep: { startup: 9 },
      projectile: { startup: 10, recovery: 12, damage: 8 },
    }),
  },
  cinder: {
    id: 'cinder', name: 'Cinder Ashworth', title: 'Mirror of Fire',
    tagline: 'He throws fire and punishes anyone who jumps.',
    color: '#ff5252', dark: '#a11818', light: '#ffb3a0', accent: '#ff1744',
    width: 50, height: 116, speed: 270, hp: MAX_HP, weight: 1.0,
    jumpV: 870, reach: 1.0, damageMul: 1.08, speedMul: 1.0,
    projectile: { color: '#ff6b4a', radius: 12, speed: 470, name: 'Cinderball' },
    bark: ['Jump, and I will catch you mid-air.', 'Fire answers fire.'],
    moves: moves({
      projectile: { startup: 9, recovery: 12, damage: 10 },
      uppercut: { startup: 6, damage: 13, range: 64 },
      heavy: { damage: 14 },
    }),
  },
  tempest: {
    id: 'tempest', name: 'Tempest Rowan', title: 'Rushdown Storm',
    tagline: 'Relentless pressure. Never let him breathe.',
    color: '#b388ff', dark: '#5e35b1', light: '#d1c4e9', accent: '#7c4dff',
    width: 48, height: 118, speed: 330, hp: MAX_HP, weight: 0.95,
    jumpV: 900, reach: 0.95, damageMul: 1.0, speedMul: 1.15,
    projectile: { color: '#c9a7ff', radius: 10, speed: 520, name: 'Storm Dart' },
    bark: ['No rest. No mercy.', 'Feel the storm, little lantern.'],
    moves: moves({
      jab: { startup: 4, recovery: 6 }, forward: { startup: 7, recovery: 9, range: 82 },
      heavy: { startup: 11, recovery: 14, damage: 12 },
      sweep: { startup: 9, recovery: 14 },
    }),
  },
  warden: {
    id: 'warden', name: 'Warden Halloway', title: 'Keeper of the Last Lantern',
    tagline: 'The final keeper. The last lantern is his.',
    color: '#ffd54f', dark: '#8d6e00', light: '#ffe082', accent: '#ffab00',
    width: 64, height: 138, speed: 220, hp: 130, weight: 1.4,
    jumpV: 760, reach: 1.15, damageMul: 1.15, speedMul: 0.9,
    projectile: { color: '#ffd94d', radius: 15, speed: 400, name: 'Lantern Flare' },
    bark: ['The lanterns chose me.', 'Kneel before the last light.'],
    moves: moves({
      jab: { range: 62, damage: 7 }, forward: { range: 92, damage: 10 },
      heavy: { range: 110, damage: 16, startup: 16, recovery: 21 },
      sweep: { range: 100, damage: 10 }, uppercut: { damage: 13 },
      projectile: { damage: 11, startup: 11 },
    }),
  },
};

export const PLAYABLE = ['ember', 'gale'];
// The arcade ladder, in order.
export const LADDER = ['pip', 'mirelle', 'cinder', 'tempest', 'warden'];

// A live fighter in a match: position, health, meter and combat state.
export function makeFighter(defId, slot, x) {
  const def = FIGHTERS[defId];
  return {
    def, defId, slot,
    x, y: 0, vx: 0, vy: 0, // y is height above the floor (0 = grounded)
    facing: slot === 0 ? 1 : -1,
    hp: def.hp, maxHp: def.hp, meter: 0,
    state: 'idle', stateT: 0, // idle | walk | jump | attack | block | hit | down | ko | win
    move: null, moveName: '', moveT: 0, attackDidHit: false,
    blocking: false, crouch: false, onGround: true,
    roundsWon: 0, dashT: 0, dashDir: 0, dashCd: 0,
    burst: 0, burstT: 0, // Lantern Burst remaining seconds
    hitstun: 0, blockstun: 0, downT: 0,
    upgrades: { damage: 0, speed: 0, hp: 0, meter: 0 },
    flash: 0, // white hit flash timer
    lastMove: null, // {name, startup, active, recovery} for the training readout
    wins: 0,
  };
}

// Effective stats after shop upgrades.
export function effDamage(f) { return f.def.damageMul * (1 + 0.08 * f.upgrades.damage) * (f.burstT > 0 ? 1.15 : 1); }
export function effSpeed(f) { return f.def.speed * f.def.speedMul * (1 + 0.10 * f.upgrades.speed) * (f.burstT > 0 ? 1.15 : 1); }
export function effMeterGain(f) { return (1 + 0.25 * f.upgrades.meter) * (f.burstT > 0 ? 1 : 1); }
export function bodyBox(f) {
  const h = f.def.height * (f.state === 'down' || f.state === 'ko' ? 0.42 : 1);
  const w = f.def.width;
  return { x: f.x - w / 2, y: f.y, w, h };
}
