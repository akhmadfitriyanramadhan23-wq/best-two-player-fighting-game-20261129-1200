// shots.js — deterministic staged scenes for the screenshots.
// One job: put a match (or the shop) into an exact mid-action state so the
// screenshots are real renders of the game's own code, never edited.
// Every scene is staged from a fixed seed and frozen: the render loop draws
// the same frame every time.
import { ARENA } from './config.js';
import { LADDER } from './fighters.js';
import { createMatch, PHASE } from './combat.js';
import { newLadder, buyItem } from './ladder.js';

function baseMatch(game, p1, p2, tint) {
  const m = createMatch(p1, p2, { tint, hype: 0 });
  m.phase = PHASE.FIGHT;
  m.phaseT = 1;
  game.match = m;
  game.mode = 'fight';
  game.hudHp = null;
  return m;
}

function stageFighter(f, x, y, hp, meter, state, moveName, moveT, facing) {
  f.x = x; f.y = y; f.hp = hp; f.meter = meter;
  f.state = state; f.stateT = 0.4;
  f.facing = facing;
  f.onGround = y <= 0;
  if (moveName) {
    f.move = f.def.moves[moveName];
    f.moveName = moveName;
    f.moveT = moveT;
    f.attackDidHit = true; // spark already drawn by hand below
  }
  return f;
}

function spark(m, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.4;
    const sp = 240 * (0.5 + ((i * 37) % 10) / 16);
    m.particles.push({ kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, t: 0.1, life: 0.5, color, size: 5 });
  }
}

// 1-cover: ladder round 2 vs Mirelle — Ember's heavy connects, Gale blocks
// with a spark, health 55 vs 40, meters half-full, hype high, timer 34.
export function shotCover(game) {
  const L = newLadder();
  L.beaten[0] = true; L.index = 1; L.coins = 340; L.coinsGross = 340; L.hype = 78;
  game.ladder = L;
  const m = baseMatch(game, 'ember', 'mirelle', 1);
  m.round = 2; m.pips = [1, 0]; m.timer = 34; m.hype = 78;
  m.announcer = 'Mirelle Tidecall: "The tide takes what it wants."';
  m.announcerT = 3;
  const [a, b] = m.fighters;
  stageFighter(a, 400, 0, 55, 52, 'attack', 'heavy', 0.30, 1);
  stageFighter(b, 500, 0, 40, 48, 'block', null, 0, -1);
  b.blocking = true;
  spark(m, 478, 95, '#ffd54f', 12);
  spark(m, 478, 95, '#ffffff', 6);
  m.particles.push({ kind: 'block', x: 478, y: 95, vx: 0, vy: 0, t: 0.05, life: 0.4, color: '#9fd8ff', size: 30 });
  m.floats.push({ x: 478, y: 150, text: '-13', color: '#ffffff', t: 0.1, life: 0.9 });
  for (let i = 0; i < 6; i++) {
    m.particles.push({ kind: 'ember', x: 380 + i * 22, y: 60 + (i % 3) * 30, vx: 10, vy: -50, t: 0.2, life: 0.9, color: '#ff9a3d', size: 3 });
  }
}

// 2-boss: Warden phase 2, EX fireball mid-flight, boss sweeping, fever flaring.
export function shotBoss(game) {
  const L = newLadder();
  L.beaten = [true, true, true, true, false]; L.index = 4; L.coins = 620; L.coinsGross = 780; L.coinsSpent = 160; L.hype = 100;
  L.upgrades = { damage: 1, speed: 1, hp: 1, meter: 1, continue: 0 };
  game.ladder = L;
  const m = baseMatch(game, 'ember', 'warden', 4);
  m.round = 3; m.pips = [1, 1]; m.timer = 41; m.hype = 100; m.fever = true; m.feverT = 6;
  m.announcer = 'Warden Halloway: "The lanterns chose me." — PHASE 2!';
  m.announcerT = 3;
  const [a, b] = m.fighters;
  stageFighter(a, 330, 0, 62, 30, 'attack', 'projectile', 0.2, 1);
  stageFighter(b, 620, 0, 38, 64, 'attack', 'sweep', 0.25, -1);
  b.hp = 38; b.maxHp = 130;
  m.projectiles.push({ x: 470, y: 78, vx: 540, owner: 0, damage: 15, ex: true, hitsLeft: 2, radius: 19, color: '#ff9a3d', name: 'Fireball', t: 0.2 });
  spark(m, 560, 100, '#ffd94d', 10);
  for (let i = 0; i < 12; i++) {
    m.particles.push({ kind: 'ember', x: 300 + i * 48, y: 40 + (i % 4) * 26, vx: 0, vy: -70, t: 0.1, life: 0.9, color: '#ffd94d', size: 4 });
  }
}

// 3-shop: Training Shop between fights, 2 rivals beaten, items with levels.
export function shotShop(game) {
  const L = newLadder();
  L.beaten = [true, true, false, false, false]; L.index = 2;
  L.coins = 480; L.coinsGross = 720; L.coinsSpent = 240; L.hype = 60;
  L.upgrades = { damage: 1, speed: 1, hp: 0, meter: 0, continue: 0 };
  game.ladder = L;
  game.mode = 'shop';
  game.shopHover = 'damage';
  game.match = null;
}

// 4-ko: the K.O. moment — winner pose, loser down, pips 2–0, hype max.
export function shotKo(game) {
  const L = newLadder();
  L.beaten = [true, true, true, false, false]; L.index = 3; L.coins = 710; L.coinsGross = 900; L.coinsSpent = 190; L.hype = 100;
  game.ladder = L;
  const m = baseMatch(game, 'ember', 'tempest', 3);
  m.round = 3; m.pips = [2, 0]; m.timer = 12; m.hype = 100; m.fever = true; m.feverT = 6;
  m.phase = PHASE.ROUND_END; m.phaseT = 0.5;
  m.banner = 'K.O.!';
  m.announcer = 'Ember takes the match — the festival roars!';
  m.announcerT = 3;
  const [a, b] = m.fighters;
  stageFighter(a, 380, 0, 71, 80, 'win', null, 0, 1);
  stageFighter(b, 560, 0, 0, 20, 'ko', null, 0, -1);
  spark(m, 540, 90, '#ffd54f', 16);
  spark(m, 540, 90, '#ffffff', 8);
  for (let i = 0; i < 14; i++) {
    m.particles.push({ kind: 'ember', x: 320 + i * 42, y: 50 + (i % 5) * 24, vx: 0, vy: -80, t: 0.15, life: 0.9, color: i % 2 ? '#ffd54f' : '#ff9a3d', size: 4 });
  }
  m.floats.push({ x: 540, y: 160, text: '-15', color: '#ffffff', t: 0.1, life: 0.9 });
}

export const SHOTS = { cover: shotCover, boss: shotBoss, shop: shotShop, ko: shotKo };

// Stage a shot by name. Returns true when the name is known.
export function stageShot(game, name) {
  const fn = SHOTS[name];
  if (!fn) return false;
  game.shotFrozen = true;
  game.shotT = 1.7; // fixed animation time so lanterns/scarves sit mid-sway
  fn(game);
  return true;
}

// Keep a staged scene alive without advancing the fight: particles and the
// timer stay exactly where the staging put them.
export function freezeMatch(m) {
  if (!m) return;
  for (const p of m.particles) p.t = Math.min(p.t, p.life - 0.01);
}
