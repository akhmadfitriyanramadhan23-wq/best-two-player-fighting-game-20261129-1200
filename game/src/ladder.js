// ladder.js — the arcade campaign: rivals, coins, hype and the Training Shop.
// One job: the meta-game between fights. combat.js owns the fights.
import { LADDER, FIGHTERS } from './fighters.js';
import { COINS, SHOP_ITEMS } from './config.js';

export function newLadder() {
  return {
    index: 0, // current rival in LADDER
    coins: 0, coinsGross: 0, coinsSpent: 0,
    hype: 0,
    upgrades: { damage: 0, speed: 0, hp: 0, meter: 0, continue: 0 },
    beaten: LADDER.map(() => false),
    matchesWon: 0, matchesLost: 0,
    continuesUsed: 0,
  };
}

export function currentRival(ladder) { return LADDER[ladder.index]; }
export function currentRivalDef(ladder) { return FIGHTERS[LADDER[ladder.index]]; }

// Coins for one ladder match: rounds won + match win, hype-multiplied.
export function awardMatchCoins(ladder, roundsWon, perfectRounds) {
  const mult = 1 + ladder.hype / 100;
  const gross = Math.round((roundsWon * COINS.roundWin + perfectRounds * COINS.perfect + COINS.matchWin) * mult);
  ladder.coins += gross;
  ladder.coinsGross += gross;
  return gross;
}

export function awardRoundCoins(ladder, perfect) {
  const mult = 1 + ladder.hype / 100;
  const gross = Math.round((COINS.roundWin + (perfect ? COINS.perfect : 0)) * mult);
  ladder.coins += gross;
  ladder.coinsGross += gross;
  return gross;
}

export function beatRival(ladder) {
  ladder.beaten[ladder.index] = true;
  ladder.matchesWon += 1;
  ladder.index = Math.min(ladder.index + 1, LADDER.length - 1);
}

export function shopItemState(ladder, item) {
  const lvl = ladder.upgrades[item.id] || 0;
  return { level: lvl, maxed: lvl >= item.max, affordable: ladder.coins >= item.cost && lvl < item.max };
}

// Buy one level of a shop item. Returns the item or null.
export function buyItem(ladder, itemId) {
  const item = SHOP_ITEMS.find((s) => s.id === itemId);
  if (!item) return null;
  const lvl = ladder.upgrades[item.id] || 0;
  if (lvl >= item.max || ladder.coins < item.cost) return null;
  ladder.coins -= item.cost;
  ladder.coinsSpent += item.cost;
  ladder.upgrades[item.id] = lvl + 1;
  return item;
}

export function netPayout(ladder) { return ladder.coinsGross - ladder.coinsSpent; }

// Apply owned upgrades to a fighter (called when a match starts).
export function applyUpgrades(fighter, ladder) {
  fighter.upgrades = { ...ladder.upgrades };
  fighter.maxHp = fighter.def.hp + 20 * (ladder.upgrades.hp || 0);
  fighter.hp = fighter.maxHp;
}

export function ladderFinished(ladder) { return ladder.beaten.every(Boolean); }

export { SHOP_ITEMS };
