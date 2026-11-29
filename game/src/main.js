// main.js — game loop, modes and state machine.
// One job: own the game object, route input to the right mode, step the
// match and draw every frame. combat.js owns the fight; render.js draws it.
import { VIEW_W, VIEW_H, DT, KEYS } from './config.js';
import { FIGHTERS, LADDER, makeFighter } from './fighters.js';
import { createMatch, stepMatch, PHASE, matchCoins } from './combat.js';
import { aiIntent, newBrain, dummyIntent } from './ai.js';
import {
  newLadder, currentRival, awardMatchCoins, beatRival, buyItem,
  applyUpgrades, ladderFinished, SHOP_ITEMS,
} from './ladder.js';
import { newInput, attachInput, playerIntent, wasPressed, consumeClick, endFrame } from './input.js';
import { initAudio, sfx, startMusic, stopMusic, setCrowd, toggleMute } from './audio.js';
import { drawGame } from './render.js';
import { stageShot, freezeMatch } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

export const game = {
  mode: 'menu', t: 0, paused: false,
  ladder: newLadder(),
  match: null, matchKind: null, // 'arcade' | 'versus' | 'cpu' | 'training'
  p1Id: 'ember', p2Id: 'gale',
  selectFor: 'p1', selectCards: null,
  menuHover: -1, selectHover: null, shopHover: null,
  dummyMode: 'stand',
  over: null, hudHp: null,
  shotFrozen: false, shotT: 1.7,
  menuFighterA: makeFighter('ember', 0, 120),
  menuFighterB: makeFighter('gale', 1, 840),
  brains: [newBrain(), newBrain()],
  perfectRounds: 0, coinsAwarded: false,
  prevHp: [0, 0], prevPhase: '',
  autopilot: false,
};
window.__game = game;

const input = newInput();
attachInput(input, canvas);

// ---------- match setup ----------
function startMatch(p1Id, p2Id, kind) {
  const m = createMatch(p1Id, p2Id, { tint: kind === 'arcade' ? game.ladder.index % 5 : 0, hype: game.ladder.hype });
  if (kind === 'arcade' || kind === 'cpu') applyUpgrades(m.fighters[0], game.ladder);
  game.match = m;
  game.matchKind = kind;
  game.mode = kind === 'training' ? 'training' : 'fight';
  game.hudHp = null;
  game.perfectRounds = 0;
  game.coinsAwarded = false;
  game.prevHp = [m.fighters[0].hp, m.fighters[1].hp];
  game.prevPhase = m.phase;
  game.paused = false;
  setCrowd(0.1);
  startMusic();
}

function startArcade() {
  const rival = currentRival(game.ladder);
  startMatch(game.p1Id, rival, 'arcade');
  game.match.announcer = `${FIGHTERS[rival].name} steps onto the bridge…`;
  game.match.announcerT = 2.2;
}

function startVersus(cpu) {
  startMatch(game.p1Id, game.p2Id, cpu ? 'cpu' : 'versus');
}

function startTraining() {
  startMatch(game.p1Id, 'gale', 'training');
  game.match.announcer = 'Training — the dummy awaits your moves.';
  game.match.announcerT = 2.5;
}

// ---------- mode transitions ----------
function toMenu() {
  game.mode = 'menu';
  game.match = null;
  game.paused = false;
  setCrowd(0);
  startMusic();
}

function toSelect(forWho, cards) {
  game.mode = 'select';
  game.selectFor = forWho;
  game.selectCards = cards || null;
}

function toShop() {
  game.mode = 'shop';
  game.shopHover = null;
  setCrowd(0.2);
}

function showOver(win, title, sub, detail) {
  game.mode = 'over';
  game.over = { win, title, sub, detail };
  setCrowd(0);
}

// ---------- match-end handling ----------
function handleMatchEnd(m) {
  if (game.coinsAwarded) return;
  game.coinsAwarded = true;
  const playerWon = m.matchWinner === 0;
  if (game.matchKind === 'arcade') {
    if (playerWon) {
      const gross = awardMatchCoins(game.ladder, m.pips[0], game.perfectRounds);
      game.ladder.hype = m.hype;
      beatRival(game.ladder);
      if (ladderFinished(game.ladder)) {
        showOver(true, 'CHAMPION OF THE LANTERNS!', 'You beat all five rivals and claimed the Last Lantern.',
          `Coins earned: ${gross} this match · ${game.ladder.coinsGross} total · Net ${game.ladder.coinsGross - game.ladder.coinsSpent}`);
      } else {
        toShop();
      }
    } else {
      game.ladder.matchesLost += 1;
      const keep = game.ladder.upgrades.continue > 0;
      showOver(false, 'DEFEATED', `${FIGHTERS[currentRival(game.ladder)].name} holds the bridge — for now.`,
        keep ? 'Your Extra Continue keeps your coins. Press Enter to retry the rival.' : 'Your coins stay with you. Press Enter to retry the rival.');
    }
  } else if (game.matchKind === 'training') {
    // Endless training: start a fresh round against a fresh dummy.
    game.coinsAwarded = false;
    startTraining();
  } else {
    const w = m.fighters[m.matchWinner];
    showOver(true, `${w.def.name.toUpperCase()} WINS!`,
      game.matchKind === 'versus' ? 'Player ' + (m.matchWinner + 1) + ' takes the match.' : 'You beat the CPU rival.',
      `Final score ${m.pips[0]}–${m.pips[1]} · Round ${m.round}`);
  }
  sfx.coin();
}

// ---------- input per mode ----------
function pointIn(px, py, x, y, w, h) { return px >= x && px <= x + w && py >= y && py <= y + h; }

function updateMenu() {
  const mx = input.mouse.x, my = input.mouse.y;
  game.menuHover = -1;
  for (let i = 0; i < 4; i++) if (pointIn(mx, my, 180, 300 + i * 62 - 26, 600, 50)) game.menuHover = i;
  const click = consumeClick(input);
  let choice = -1;
  if (wasPressed(input, 'Digit1')) choice = 0;
  if (wasPressed(input, 'Digit2')) choice = 1;
  if (wasPressed(input, 'Digit3')) choice = 2;
  if (wasPressed(input, 'Digit4')) choice = 3;
  if (click && game.menuHover >= 0) choice = game.menuHover;
  if (choice === -1) return;
  initAudio(); sfx.click();
  if (choice === 0) { game.ladder = newLadder(); game.afterSelect = 'arcade'; toSelect('p1'); }
  if (choice === 1) { toSelect('p1'); game.afterSelect = 'versus'; }
  if (choice === 2) { toSelect('p1'); game.afterSelect = 'cpu'; }
  if (choice === 3) { toSelect('p1'); game.afterSelect = 'training'; }
}

function updateSelect() {
  const cards = game.selectCards || [{ id: 'ember' }, { id: 'gale' }];
  const layout = game.selectLayout || cards.map((c) => ({ id: c.id, x: c.x || 190, y: 150, w: 270, h: 380 }));
  const mx = input.mouse.x, my = input.mouse.y;
  game.selectHover = null;
  for (const c of layout) if (pointIn(mx, my, c.x, c.y, c.w, c.h)) game.selectHover = c.id;
  const click = consumeClick(input);
  let pick = null;
  if (click && game.selectHover) pick = game.selectHover;
  if (!game.selectCards) {
    if (wasPressed(input, 'KeyF')) pick = 'ember';
    if (wasPressed(input, 'KeyG')) pick = 'gale';
  } else {
    for (let i = 0; i < cards.length; i++) if (wasPressed(input, 'Digit' + (i + 1))) pick = cards[i].id;
  }
  if (wasPressed(input, 'Escape')) { toMenu(); return; }
  if (!pick) return;
  initAudio(); sfx.click();
  if (game.selectFor === 'p1') {
    game.p1Id = pick;
    if (game.afterSelect === 'versus') { game.selectFor = 'p2'; game.selectHover = null; return; }
    if (game.afterSelect === 'cpu') {
      game.selectFor = 'cpu';
      game.selectCards = LADDER.map((id) => ({ id }));
      game.selectHover = null;
      return;
    }
    if (game.afterSelect === 'training') { startTraining(); return; }
    startArcade();
  } else if (game.selectFor === 'p2') {
    game.p2Id = pick;
    startVersus(false);
  } else if (game.selectFor === 'cpu') {
    game.p2Id = pick;
    startVersus(true);
  }
}

function updateShop() {
  const mx = input.mouse.x, my = input.mouse.y;
  game.shopHover = null;
  SHOP_ITEMS.forEach((item, i) => {
    if (pointIn(mx, my, 130, 190 + i * 74, 700, 62)) game.shopHover = item.id;
  });
  const click = consumeClick(input);
  if (click && game.shopHover) {
    const bought = buyItem(game.ladder, game.shopHover);
    if (bought) { sfx.coin(); } else { sfx.block(); }
  }
  const by = 190 + SHOP_ITEMS.length * 74 + 16;
  if (click && pointIn(click.x, click.y, 250, by, 460, 52)) {
    sfx.bell();
    startArcade();
    return;
  }
  if (wasPressed(input, 'Enter')) startArcade();
  if (wasPressed(input, 'Escape')) toMenu();
}

function updateOver() {
  const click = consumeClick(input);
  if (click || wasPressed(input, 'Enter') || wasPressed(input, 'Space')) {
    if (game.matchKind === 'arcade' && game.over && !game.over.win) { startArcade(); return; }
    toMenu();
  }
}

function updateFight(dt) {
  const m = game.match;
  if (!m) return;
  if (wasPressed(input, KEYS.pause)) { game.paused = !game.paused; sfx.click(); }
  if (wasPressed(input, KEYS.menu)) { toMenu(); return; }
  if (wasPressed(input, KEYS.restart)) { startMatch(game.p1Id, game.p2Id, game.matchKind); return; }
  if (game.paused) return;

  // Training dummy keys.
  if (game.mode === 'training') {
    if (wasPressed(input, 'Digit1')) game.dummyMode = 'stand';
    if (wasPressed(input, 'Digit2')) game.dummyMode = 'block';
    if (wasPressed(input, 'Digit3')) game.dummyMode = 'jump';
    if (wasPressed(input, 'Digit4')) game.dummyMode = 'walk';
  }

  const f1 = m.fighters[0], f2 = m.fighters[1];
  const foeDir1 = f2.x >= f1.x ? 1 : -1;
  const foeDir2 = f1.x >= f2.x ? 1 : -1;
  const in1 = game.autopilot ? aiIntent(m, 0, game.brains[0]) : playerIntent(input, KEYS.p1, foeDir1, f1);
  let in2;
  if (game.matchKind === 'versus') in2 = playerIntent(input, KEYS.p2, foeDir2, f2);
  else if (game.matchKind === 'training') in2 = dummyIntent(game.dummyMode, m.frame);
  else in2 = aiIntent(m, 1, game.brains[1]);

  const prevPhase = m.phase;
  const hpBefore = [f1.hp, f2.hp];
  stepMatch(m, in1, in2, dt);
  // Sound cues from state changes.
  for (let i = 0; i < 2; i++) {
    if (m.fighters[i].hp < hpBefore[i]) {
      if (m.fighters[i].state === 'block') sfx.block();
      else sfx.punch(m.fighters[i].hp <= 0);
    }
  }
  if (prevPhase === PHASE.INTRO && m.phase === PHASE.FIGHT) sfx.bell();
  if (prevPhase === PHASE.FIGHT && m.phase === PHASE.ROUND_END) {
    sfx.ko();
    if (m.roundWinner === 0 && m.fighters[0].hp >= m.fighters[0].maxHp) game.perfectRounds += 1;
  }
  if (m.phase === PHASE.MATCH_END && m.phaseT > 2.2) handleMatchEnd(m);
  setCrowd(m.hype / 100);
}

// ---------- main loop ----------
let last = performance.now();
let shotReadySent = false;

function frame(now) {
  const rawDt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (game.shotFrozen) {
    // Frozen staged scene: draw the same frame every time.
    freezeMatch(game.match);
    drawGame(ctx, game, game.shotT);
    if (!shotReadySent) { shotReadySent = true; window.__shotReady = true; }
    requestAnimationFrame(frame);
    return;
  }
  game.t += rawDt;
  const dt = Math.min(rawDt, DT * 2);

  if (wasPressed(input, KEYS.mute)) toggleMute();
  if (game.mode === 'menu') updateMenu();
  else if (game.mode === 'select') updateSelect();
  else if (game.mode === 'shop') updateShop();
  else if (game.mode === 'over') updateOver();
  else if (game.mode === 'fight' || game.mode === 'training') updateFight(dt);

  drawGame(ctx, game, game.t);
  endFrame(input);
  requestAnimationFrame(frame);
}

// ---------- boot ----------
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (params.get('demo') === '1') {
  game.autopilot = true;
  startArcade();
  window.__demo = true;
} else if (shot) {
  initAudio();
  if (stageShot(game, shot)) {
    window.__shotReady = false;
  } else {
    window.__shotReady = true; // unknown shot: do not hang the shooter
  }
}
requestAnimationFrame(frame);
