// ai.js — the five rivals' personalities, plus the training dummy.
// One job: turn a match state into an input intent for the CPU fighter.
// Each rival is a named personality: reach, tempo, habits and a weakness
// the player can learn — that is the match-up depth.
import { ARENA } from './config.js';

// Personality per rival id. aggression: how often it attacks; zone: preferred
// distance; projectile: how often it throws one at range; patience: reaction
// time in seconds; jumpy, dasher, blocker: habit weights 0..1.
export const AI_PERSONALITY = {
  pip:      { aggression: 0.45, zone: 120, projectile: 0.25, patience: 0.42, jumpy: 0.05, dasher: 0.1, blocker: 0.25, name: 'Pip Thornwhistle', tip: 'His arms are long — bait the heavy, then dash in.' },
  mirelle:  { aggression: 0.6, zone: 70, projectile: 0.3, patience: 0.3, jumpy: 0.25, dasher: 0.5, blocker: 0.2, name: 'Mirelle Tidecall', tip: 'She dashes in and out — hold your ground and sweep.' },
  cinder:   { aggression: 0.55, zone: 260, projectile: 0.7, patience: 0.34, jumpy: 0.1, dasher: 0.2, blocker: 0.3, name: 'Cinder Ashworth', tip: 'He throws fire and punishes jumps — walk in and block.' },
  tempest:  { aggression: 0.85, zone: 55, projectile: 0.1, patience: 0.2, jumpy: 0.3, dasher: 0.45, blocker: 0.1, name: 'Tempest Rowan', tip: 'Relentless pressure — uppercut him out of the air.' },
  warden:   { aggression: 0.6, zone: 90, projectile: 0.45, patience: 0.3, jumpy: 0.08, dasher: 0.15, blocker: 0.4, name: 'Warden Halloway', tip: 'The boss sweeps wide below 40% — jump the lantern arc.' },
  ember:    { aggression: 0.6, zone: 80, projectile: 0.4, patience: 0.32, jumpy: 0.15, dasher: 0.2, blocker: 0.25, name: 'Ember', tip: '' },
  gale:     { aggression: 0.65, zone: 70, projectile: 0.4, patience: 0.28, jumpy: 0.25, dasher: 0.35, blocker: 0.2, name: 'Gale', tip: '' },
};

function blank() {
  return { left: false, right: false, jump: false, block: false, jab: false, heavy: false,
    special: false, dash: false, dashDir: 0, throw: false, burst: false,
    forward: false, uppercut: false, sweep: false };
}

// Decide the CPU's intent this tick. `ai` is the fighter's persistent brain
// ({decideT, plan, planT}) so decisions are sticky for a few frames.
export function aiIntent(m, fi, ai) {
  const me = m.fighters[fi];
  const foe = m.fighters[1 - fi];
  const out = blank();
  if (m.phase !== 'fight' || me.state === 'ko' || me.state === 'down' || me.state === 'hit') return out;
  const pers = AI_PERSONALITY[me.defId] || AI_PERSONALITY.ember;
  const dist = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x ? 'right' : 'left';
  const away = foe.x > me.x ? 'left' : 'right';
  const facing = me.facing;

  // Warden phase 2: below 40% HP he gets faster and sweeps.
  const enraged = me.defId === 'warden' && me.hp < me.maxHp * 0.4;
  const patience = pers.patience * (enraged ? 0.6 : 1);

  ai.decideT -= 1 / 60;
  if (ai.decideT <= 0) {
    ai.decideT = patience * (0.7 + Math.random() * 0.6);
    ai.plan = pickPlan(m, fi, pers, dist, enraged);
    ai.planT = 0.25 + Math.random() * 0.35;
  }
  ai.planT -= 1 / 60;
  const plan = ai.plan || 'approach';

  // React: block an incoming projectile, uppercut a jumping foe.
  if (foe.state === 'attack' && foe.moveName === 'projectile' && dist > 200 && Math.random() < pers.blocker + 0.3) {
    out.block = true; return out;
  }
  if (!foe.onGround && dist < 110 && Math.random() < 0.5) { out.uppercut = true; out[toward] = true; return out; }
  if (foe.state === 'attack' && dist < 90 && Math.random() < pers.blocker) { out.block = true; return out; }

  switch (plan) {
    case 'approach':
      out[toward] = true;
      if (dist < 70 && Math.random() < pers.aggression) out.jab = true;
      if (dist < 95 && Math.random() < pers.aggression * 0.6) out.forward = true;
      if (dist < 50 && Math.random() < 0.25) out.throw = true;
      if (dist > 240 && Math.random() < pers.dasher) { out.dash = true; out.dashDir = facing; }
      break;
    case 'retreat':
      out[away] = true;
      if (Math.random() < pers.dasher) { out.dash = true; out.dashDir = -facing; }
      break;
    case 'projectile':
      if (dist > 190) { out.special = true; }
      else out[toward] = true;
      break;
    case 'jumpIn':
      out.jump = true; out[toward] = true;
      if (!me.onGround && dist < 90) out.jab = true;
      break;
    case 'sweep':
      out.sweep = true; out[away] = false;
      break;
    case 'heavy':
      if (dist < 105) out.heavy = true; else out[toward] = true;
      break;
    case 'block':
      out.block = true;
      break;
    case 'burst':
      if (me.meter >= 100) out.burst = true;
      out[toward] = true;
      break;
    default:
      out[toward] = true;
  }
  // EX fireball when the meter is full and the foe is far.
  if (me.meter >= 50 && dist > 220 && Math.random() < 0.03) out.special = true;
  return out;
}

function pickPlan(m, fi, pers, dist, enraged) {
  const me = m.fighters[fi];
  const r = Math.random();
  if (me.meter >= 100 && r < 0.12) return 'burst';
  if (enraged && r < 0.3) return 'sweep';
  if (dist > 260 && r < pers.projectile) return 'projectile';
  if (dist > pers.zone + 60) {
    if (r < pers.jumpy) return 'jumpIn';
    if (r < 0.75) return 'approach';
    return 'projectile';
  }
  if (dist < 55) {
    if (r < 0.35) return 'heavy';
    if (r < 0.55) return 'sweep';
    if (r < 0.75) return 'retreat';
    return 'approach';
  }
  if (r < pers.aggression) return 'approach';
  if (r < pers.aggression + 0.15) return 'block';
  return 'approach';
}

// The training dummy: stands, blocks, or jumps on command.
export function dummyIntent(mode, frame) {
  const out = blank();
  if (mode === 'block') out.block = true;
  if (mode === 'jump') out.jump = frame % 90 < 12;
  if (mode === 'walk') {
    out.left = frame % 240 < 120;
    out.right = frame % 240 >= 120;
  }
  return out;
}

export function newBrain() { return { decideT: 0, plan: 'approach', planT: 0 }; }
