// combat.js — the fight engine: hitboxes, hitstop, damage, meter, rounds.
// One job: a match is plain data; stepMatch advances it one tick. No DOM here,
// so the same code runs in the browser and in the Node logic tests.
import {
  ARENA, GRAVITY, JUMP_V, ROUND_TIME, ROUNDS_TO_WIN, MAX_METER,
  PROJECTILE_COST, EX_COST, BURST_COST, BURST_TIME, CHIP_RATE, DT,
} from './config.js';
import { FIGHTERS, makeFighter, effDamage, effSpeed, effMeterGain, bodyBox } from './fighters.js';

export const PHASE = { INTRO: 'intro', FIGHT: 'fight', ROUND_END: 'roundEnd', MATCH_END: 'matchEnd' };

export function createMatch(p1Id, p2Id, opts = {}) {
  const m = {
    p1Id, p2Id,
    fighters: [makeFighter(p1Id, 0, ARENA.left + 260), makeFighter(p2Id, 1, ARENA.right - 260)],
    timer: ROUND_TIME, round: 1, pips: [0, 0],
    phase: PHASE.INTRO, phaseT: 0,
    roundWinner: -1, matchWinner: -1, draw: false,
    projectiles: [], particles: [], floats: [],
    hitstop: 0, shake: 0, slowmo: 0, timeScale: 1,
    hype: opts.hype || 0, fever: false, feverT: 0,
    announcer: 'ROUND 1', announcerT: 2.2, banner: '',
    lastMove: null, koAt: 0,
    coinsEarned: 0, perfect: false,
    tint: opts.tint || 0,
    frame: 0, log: [],
  };
  return m;
}

export function other(m, i) { return m.fighters[1 - i]; }

function gainMeter(f, amount) {
  f.meter = Math.max(0, Math.min(MAX_METER, f.meter + amount * effMeterGain(f)));
}

function addFloat(m, x, y, text, color) {
  m.floats.push({ x, y, text, color, t: 0, life: 0.9 });
}

function spawnSparks(m, x, y, color, n, big) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.3;
    const sp = (big ? 320 : 190) * (0.5 + ((i * 37) % 10) / 16);
    m.particles.push({
      kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
      t: 0, life: big ? 0.5 : 0.32, color, size: big ? 5 : 3,
    });
  }
}

function spawnEmber(m, x, y, color) {
  m.particles.push({ kind: 'ember', x, y, vx: (Math.random() - 0.5) * 40, vy: -40 - Math.random() * 60, t: 0, life: 0.9, color, size: 3 });
}

// Start an attack if the fighter can act. Returns true when it started.
export function startAttack(m, fi, name) {
  const f = m.fighters[fi];
  if (f.state === 'ko' || f.state === 'down' || f.state === 'hit') return false;
  if (f.state === 'attack' || f.hitstun > 0 || f.blockstun > 0) return false;
  const move = f.def.moves[name];
  if (!move) return false;
  if (name === 'projectile') {
    if (f.meter < PROJECTILE_COST) return false;
    const ex = f.meter >= EX_COST;
    f.meter -= ex ? EX_COST : PROJECTILE_COST;
    f.exShot = ex;
  }
  if (name === 'throw') {
    const foe = other(m, fi);
    if (Math.abs(foe.x - f.x) > move.range + 14 || foe.state === 'down' || foe.state === 'ko') return false;
  }
  if (!f.onGround && name !== 'air' && name !== 'projectile') return false;
  f.state = 'attack'; f.stateT = 0;
  f.move = move; f.moveName = name; f.moveT = 0; f.attackDidHit = false;
  f.lastMove = { name, startup: move.startup, active: move.active, recovery: move.recovery, fighter: f.def.name };
  m.lastMove = f.lastMove;
  return true;
}

function fireProjectile(m, fi) {
  const f = m.fighters[fi];
  const ex = !!f.exShot;
  const p = f.def.projectile;
  m.projectiles.push({
    x: f.x + f.facing * (f.def.width / 2 + 14), y: 78,
    vx: f.facing * p.speed * (ex ? 1.25 : 1),
    owner: fi, damage: (ex ? f.def.moves.projectile.damage + 5 : f.def.moves.projectile.damage),
    ex, hitsLeft: ex ? 2 : 1, radius: p.radius * (ex ? 1.5 : 1), color: p.color,
    name: p.name, t: 0,
  });
  f.exShot = false;
}

// The attack hitbox for the active frames of a move.
function attackBox(f) {
  const mv = f.move;
  const front = f.x + f.facing * (f.def.width / 2);
  const reach = mv.range * f.def.reach;
  const x0 = f.facing > 0 ? front : front - reach;
  let y0 = 30, h = 80;
  if (mv.height === 'low') { y0 = 0; h = 46; }
  if (mv.height === 'high') { y0 = 55; h = 95; }
  if (f.moveName === 'uppercut') { y0 = 50; h = 105; }
  return { x: x0, y: y0 + f.y, w: reach, h };
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function resolveHit(m, att, def, mv, opts = {}) {
  const dmg = Math.round(mv.damage * effDamage(att) * (opts.mult || 1));
  const facingAtt = Math.sign(att.x - def.x) !== 0 ? Math.sign(att.x - def.x) : 1;
  const canBlock = def.blocking && def.onGround && def.state !== 'hit' && def.state !== 'down'
    && def.state !== 'ko' && !mv.unblockable && mv.height !== 'low'
    && Math.sign(def.facing) === facingAtt;
  const hx = def.x + (att.facing > 0 ? -def.def.width / 2 : def.def.width / 2);
  const hy = 90 + def.y;
  if (canBlock) {
    const chip = Math.max(1, Math.round(dmg * CHIP_RATE));
    def.hp = Math.max(0, def.hp - chip);
    def.blockstun = 0.22; def.state = 'block'; def.stateT = 0;
    def.vx = att.facing * 130;
    gainMeter(def, 5);
    m.particles.push({ kind: 'block', x: hx, y: hy, vx: 0, vy: 0, t: 0, life: 0.22, color: '#9fd8ff', size: 26 });
    addFloat(m, hx, hy + 46, `-${chip}`, '#9fd8ff');
    m.shake = Math.max(m.shake, 2);
    return 'block';
  }
  def.hp = Math.max(0, def.hp - dmg);
  gainMeter(att, dmg * 0.9);
  gainMeter(def, dmg * 0.5);
  m.hype = Math.min(100, m.hype + (mv.knockdown ? 7 : 5) + (dmg >= 13 ? 3 : 0));
  if (m.hype >= 100 && !m.fever) { m.fever = true; m.feverT = 6; m.announcer = 'FEVER! The lanterns flare!'; m.announcerT = 1.6; }
  def.flash = 0.12;
  const launched = !!mv.launch;
  if (mv.knockdown || def.hp <= 0) {
    def.state = 'down'; def.downT = mv.knockdown ? 0.85 : 1.1; def.stateT = 0;
    def.vy = launched || mv.knockdown ? 420 : 0; def.onGround = false;
  } else if (launched) {
    def.state = 'hit'; def.hitstun = 0.55; def.stateT = 0;
    def.vy = 520; def.onGround = false;
  } else {
    def.state = 'hit'; def.hitstun = 0.16 + dmg * 0.012; def.stateT = 0;
  }
  def.vx = att.facing * mv.kb * (def.def.weight || 1);
  m.hitstop = Math.max(m.hitstop, mv.hitstop / 60);
  m.shake = Math.max(m.shake, mv.damage >= 13 ? 7 : 4);
  spawnSparks(m, hx, hy, mv.damage >= 13 ? '#ffd54f' : '#ffffff', mv.damage >= 13 ? 14 : 9, mv.damage >= 13);
  for (let i = 0; i < 3; i++) spawnEmber(m, hx, hy, att.def.color);
  addFloat(m, hx, hy + 46, `-${dmg}`, '#ffffff');
  if (def.hp <= 0) endRound(m, att.slot);
  return 'hit';
}

function endRound(m, winnerSlot) {
  if (m.phase !== PHASE.FIGHT) return;
  m.phase = PHASE.ROUND_END; m.phaseT = 0;
  m.roundWinner = winnerSlot;
  m.slowmo = 0.9; m.timeScale = 0.25;
  m.banner = 'K.O.!';
  m.announcer = `${m.fighters[winnerSlot].def.name} takes the round!`;
  m.announcerT = 2.0;
  const loser = m.fighters[1 - winnerSlot];
  loser.state = 'ko'; loser.stateT = 0;
  const win = m.fighters[winnerSlot];
  if (win.state !== 'ko') { win.state = 'win'; win.stateT = 0; win.move = null; }
  m.pips[winnerSlot] += 1;
  // Comeback hype: winning a round at low HP fires the crowd up.
  if (win.hp <= 30) m.hype = Math.min(100, m.hype + 20);
  m.log.push(`round ${m.round} winner p${winnerSlot + 1}`);
}

function endRoundByTimeout(m) {
  if (m.phase !== PHASE.FIGHT) return;
  const [a, b] = m.fighters;
  m.phase = PHASE.ROUND_END; m.phaseT = 0;
  m.banner = 'TIME UP';
  if (a.hp === b.hp) {
    m.draw = true; m.roundWinner = -1;
    m.announcer = 'A draw — the round is replayed!';
  } else {
    const w = a.hp > b.hp ? 0 : 1;
    m.roundWinner = w;
    m.pips[w] += 1;
    m.fighters[w].state = 'win'; m.fighters[w].stateT = 0;
    m.fighters[1 - w].state = 'idle'; m.fighters[1 - w].stateT = 0;
    m.announcer = `${m.fighters[w].def.name} takes the round on health!`;
  }
  m.announcerT = 2.0;
  m.log.push(`round ${m.round} timeout`);
}

function resetRound(m) {
  m.fighters[0].x = ARENA.left + 260; m.fighters[1].x = ARENA.right - 260;
  for (const f of m.fighters) {
    f.y = 0; f.vx = 0; f.vy = 0; f.hp = f.maxHp; f.meter = Math.min(f.meter, 40);
    f.state = 'idle'; f.stateT = 0; f.move = null; f.burstT = 0;
    f.hitstun = 0; f.blockstun = 0; f.onGround = true; f.facing = f.slot === 0 ? 1 : -1;
  }
  m.projectiles = []; m.timer = ROUND_TIME;
  m.phase = PHASE.INTRO; m.phaseT = 0; m.banner = '';
  m.announcer = `ROUND ${m.round}`; m.announcerT = 2.2;
  m.timeScale = 1; m.slowmo = 0; m.hitstop = 0;
}

function finishMatch(m) {
  m.phase = PHASE.MATCH_END; m.phaseT = 0;
  m.matchWinner = m.pips[0] >= ROUNDS_TO_WIN ? 0 : 1;
  const w = m.fighters[m.matchWinner];
  w.state = 'win'; w.stateT = 0;
  m.announcer = `${w.def.name} wins the match!`;
  m.announcerT = 3;
  m.log.push(`match winner p${m.matchWinner + 1}`);
}

// One fighter's per-tick update. `inp` is the resolved input for this tick.
function updateFighter(m, fi, inp, dt) {
  const f = m.fighters[fi];
  const foe = other(m, fi);
  f.stateT += dt;
  if (f.flash > 0) f.flash -= dt;
  if (f.burstT > 0) f.burstT -= dt;
  if (f.dashCd > 0) f.dashCd -= dt;

  // Face the opponent whenever free to act.
  if (f.state !== 'attack' && f.state !== 'hit' && f.state !== 'down' && f.state !== 'ko') {
    f.facing = foe.x >= f.x ? 1 : -1;
  }

  if (f.state === 'ko' || f.state === 'win') { applyPhysics(f, dt); return; }

  if (f.state === 'hit') {
    if (f.hitstun > 0) { f.hitstun -= dt; applyPhysics(f, dt); return; }
    f.state = 'idle'; f.stateT = 0;
  }
  if (f.state === 'down') {
    if (f.downT > 0) { f.downT -= dt; applyPhysics(f, dt); return; }
    f.state = 'idle'; f.stateT = 0; f.y = 0; f.vy = 0; f.onGround = true;
  }
  if (f.state === 'block') {
    if (f.blockstun > 0) { f.blockstun -= dt; applyPhysics(f, dt); return; }
    if (!inp.block) { f.state = 'idle'; f.stateT = 0; }
    else { applyPhysics(f, dt); return; }
  }

  if (f.state === 'attack') {
    const mv = f.move;
    f.moveT += dt;
    const t = f.moveT * 60; // frames
    if (f.moveName === 'projectile' && t >= mv.startup && !f.attackDidHit) {
      f.attackDidHit = true; fireProjectile(m, fi);
    }
    if (t >= mv.startup && t < mv.startup + mv.active && !f.attackDidHit) {
      const box = attackBox(f);
      const foeBox = bodyBox(foe);
      if (foe.state !== 'down' && foe.state !== 'ko' && boxesOverlap(box, foeBox)) {
        f.attackDidHit = true;
        resolveHit(m, f, foe, mv);
      } else if (f.moveName === 'throw') {
        // Throw whiffs if the foe stepped out of range.
        f.attackDidHit = true;
      }
    }
    if (t >= mv.startup + mv.active + mv.recovery) {
      f.state = 'idle'; f.stateT = 0; f.move = null; f.moveT = 0;
    }
    applyPhysics(f, dt);
    return;
  }

  // Free to act.
  if (f.onGround) f.state = 'idle';
  else if (f.state !== 'jump') f.state = 'jump';

  if (inp.burst && f.meter >= BURST_COST && f.burstT <= 0) {
    f.meter -= BURST_COST; f.burstT = BURST_TIME;
    m.announcer = `${f.def.name} ignites a Lantern Burst!`; m.announcerT = 1.6;
    for (let i = 0; i < 10; i++) spawnEmber(m, f.x, 60 + i * 6, '#ffd54f');
  }
  if (inp.dash && f.dashCd <= 0 && f.onGround) {
    f.dashT = 0.16; f.dashDir = inp.dashDir || f.facing; f.dashCd = 0.45;
    f.vx = f.dashDir * effSpeed(f) * 2.6;
  }
  if (inp.jump && f.onGround) {
    f.vy = f.def.jumpV; f.onGround = false; f.state = 'jump'; f.stateT = 0;
  }
  if (inp.jab) { if (startAttack(m, fi, f.onGround ? 'jab' : 'air')) return; }
  if (inp.heavy) { if (startAttack(m, fi, 'heavy')) return; }
  if (inp.special) { if (startAttack(m, fi, 'projectile')) return; }
  if (inp.throw) { if (startAttack(m, fi, 'throw')) return; }
  if (inp.forward) { if (startAttack(m, fi, 'forward')) return; }
  if (inp.uppercut) { if (startAttack(m, fi, 'uppercut')) return; }
  if (inp.sweep) { if (startAttack(m, fi, 'sweep')) return; }

  // Block (held) — attacks above win over a held block key this tick.
  f.blocking = !!inp.block && f.onGround;
  if (f.blocking) { f.state = 'block'; f.stateT = 0; f.vx = 0; applyPhysics(f, dt); return; }

  // Movement.
  let mx = 0;
  if (inp.left) mx -= 1;
  if (inp.right) mx += 1;
  if (f.dashT > 0) { f.dashT -= dt; }
  else {
    f.vx = mx * effSpeed(f);
    if (mx !== 0 && f.onGround) f.state = 'walk';
  }
  applyPhysics(f, dt);
}

function applyPhysics(f, dt) {
  f.x += f.vx * dt;
  if (!f.onGround) {
    f.vy -= GRAVITY * dt;
    f.y += f.vy * dt;
    if (f.y <= 0) { f.y = 0; f.vy = 0; f.onGround = true; if (f.state === 'jump') { f.state = 'idle'; f.stateT = 0; } }
  }
  // Arena bounds and body push-apart are handled by stepMatch.
  if (f.x < ARENA.left + f.def.width / 2) f.x = ARENA.left + f.def.width / 2;
  if (f.x > ARENA.right - f.def.width / 2) f.x = ARENA.right - f.def.width / 2;
  if (f.vx > 0) f.vx = Math.max(0, f.vx - 2600 * dt);
  if (f.vx < 0) f.vx = Math.min(0, f.vx + 2600 * dt);
  if (Number.isNaN(f.x) || Number.isNaN(f.y)) { f.x = ARENA.left + 200; f.y = 0; f.vx = 0; f.vy = 0; }
}

function updateProjectiles(m, dt) {
  for (const p of m.projectiles) {
    p.x += p.vx * dt; p.t += dt;
    const foe = m.fighters[1 - p.owner];
    const box = bodyBox(foe);
    const hit = p.x > box.x - p.radius && p.x < box.x + box.w + p.radius
      && p.y > box.y - 10 && p.y < box.y + box.h + 10;
    if (hit && foe.state !== 'down' && foe.state !== 'ko') {
      const mv = { ...m.fighters[p.owner].def.moves.projectile, damage: p.damage };
      const res = resolveHit(m, m.fighters[p.owner], foe, mv);
      if (res === 'block' || !p.ex) { p.dead = true; }
      else { p.hitsLeft -= 1; if (p.hitsLeft <= 0) p.dead = true; }
      continue;
    }
    if (p.x < ARENA.left - 40 || p.x > ARENA.right + 40) p.dead = true;
  }
  m.projectiles = m.projectiles.filter((p) => !p.dead);
}

function updateParticles(m, dt) {
  for (const p of m.particles) {
    p.t += dt;
    p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt;
    if (p.kind === 'spark') p.vy += 500 * dt;
  }
  m.particles = m.particles.filter((p) => p.t < p.life);
  for (const fl of m.floats) { fl.t += dt; fl.y += 34 * dt; }
  m.floats = m.floats.filter((fl) => fl.t < fl.life);
}

// Advance the match one tick (dt seconds of game time).
export function stepMatch(m, in1, in2, dt) {
  m.frame += 1;
  if (m.slowmo > 0) { m.slowmo -= dt; if (m.slowmo <= 0) m.timeScale = 1; }
  if (m.announcerT > 0) m.announcerT -= dt;
  if (m.feverT > 0) { m.feverT -= dt; if (m.feverT <= 0) m.fever = false; }
  if (m.shake > 0) m.shake = Math.max(0, m.shake - dt * 26);

  if (m.phase === PHASE.INTRO) {
    m.phaseT += dt;
    if (m.phaseT >= 2.2) { m.phase = PHASE.FIGHT; m.phaseT = 0; m.announcer = 'FIGHT!'; m.announcerT = 0.9; }
    updateParticles(m, dt);
    return;
  }
  if (m.phase === PHASE.ROUND_END) {
    m.phaseT += dt;
    updateParticles(m, dt);
    updateFighter(m, 0, {}, dt * m.timeScale);
    updateFighter(m, 1, {}, dt * m.timeScale);
    if (m.phaseT >= 1.9) {
      if (m.pips[0] >= ROUNDS_TO_WIN || m.pips[1] >= ROUNDS_TO_WIN) { finishMatch(m); return; }
      if (m.draw) { m.draw = false; }
      else { m.round += 1; }
      resetRound(m);
    }
    return;
  }
  if (m.phase === PHASE.MATCH_END) {
    m.phaseT += dt;
    updateParticles(m, dt);
    updateFighter(m, 0, {}, dt);
    updateFighter(m, 1, {}, dt);
    return;
  }

  // FIGHT phase.
  const sdt = dt * m.timeScale;
  if (m.hitstop > 0) {
    m.hitstop -= dt;
    updateParticles(m, sdt * 0.2);
    return;
  }
  m.timer -= sdt;
  if (m.timer <= 0) { m.timer = 0; endRoundByTimeout(m); return; }

  updateFighter(m, 0, in1 || {}, sdt);
  updateFighter(m, 1, in2 || {}, sdt);
  // Body push-apart so fighters never overlap.
  const [a, b] = m.fighters;
  const minD = (a.def.width + b.def.width) / 2 - 6;
  const d = b.x - a.x;
  if (Math.abs(d) < minD && a.y < 60 && b.y < 60) {
    const push = (minD - Math.abs(d)) / 2;
    const dir = d >= 0 ? 1 : -1;
    a.x = Math.max(ARENA.left + a.def.width / 2, a.x - push * dir);
    b.x = Math.min(ARENA.right - b.def.width / 2, b.x + push * dir);
  }
  updateProjectiles(m, sdt);
  updateParticles(m, sdt);
}

// Coins for a finished arcade match (hype multiplier applies).
export function matchCoins(m) {
  const base = 100 + (m.perfect ? 50 : 0);
  const mult = 1 + m.hype / 100;
  return Math.round(base * mult);
}
export function roundCoins(m, perfect) {
  const mult = 1 + m.hype / 100;
  return Math.round((50 + (perfect ? 50 : 0)) * mult);
}

// Exposed for tests.
export { FIGHTERS, bodyBox as _bodyBox, attackBox as _attackBox, resolveHit as _resolveHit };
