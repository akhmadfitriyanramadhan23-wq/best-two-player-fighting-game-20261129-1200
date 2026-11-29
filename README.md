# Ember & Gale — Duel of the Last Lanterns

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/akhmadfitriyanramadhan23-wq/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/akhmadfitriyanramadhan23-wq/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

Two lantern-keepers duel on a floating festival bridge at dusk. **Ember**, the fire brawler, against **Gale**, the wind duelist — and five named rivals standing between you and the Last Lantern. A complete two-player fighting game: best-of-3 rounds, 60-second timer, hitstop, meter, hype, coins and a Training Shop. All art is drawn procedurally on canvas, all sound is synthesized with WebAudio — no assets, no network, no build step.

Entered on [make.fun](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200) — "Make the best two-player fighting game" ($100).

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Or serve `game/` with any static server and open `game/index.html` in desktop Chrome. Keyboard + mouse only; plays fully offline.

## Modes

- **Arcade Ladder (1P vs CPU)** — a 5-rival campaign: Pip Thornwhistle (long-reach grappler), Mirelle Tidecall (dash-in tide dancer), Cinder Ashworth (fireball mirror who punishes jumps), Tempest Rowan (relentless rushdown), and Warden Halloway, Keeper of the Last Lantern — a two-phase boss who sweeps wide below 40% HP. Best of 3 rounds per rival, 60 s timer.
- **Versus (2P, same keyboard)** — pick fighters, best of 3. Also **Versus CPU** against any rival.
- **Training** — a dummy (stand / block / jump / walk) with a live frame-data readout: startup / active / recovery of your last move.

## Controls

| Action | Player 1 | Player 2 |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block (hold) | S | ↓ |
| Jab | F | , |
| Heavy | G | . |
| Special (fireball / wind blade) | H | / |
| Dash | V | Right Shift |
| Throw (close, unblockable) | B | M |
| Lantern Burst (full meter) | C | N |

Combos from the basics: **F + toward** = forward strike, **G + up** = uppercut (anti-air, launches for juggles), **F + down** = sweep (low, knocks down, beats block). **P** pause, **R** restart round, **Esc** menu, **0** mute. Menus, character select and the shop are mouse-clickable.

## Systems

- **Moves with distinct reach and recovery** — jab (fast, short), forward strike (mid), heavy (slow, long, big knockback), uppercut (anti-air launch), sweep (low knockdown), throw (unblockable up close), projectile (costs a little meter).
- **Meter** — builds when you deal or take damage and on block. Half meter or more turns your special into a bigger two-hit **EX projectile**; a full meter buys **Lantern Burst**: 8 s of +15% speed and damage with a golden aura.
- **Hype / crowd** — landing hits and comebacks raise hype; hype multiplies coin payouts (up to x2.0) and at max triggers **Fever**: the lanterns flare and both fighters gain meter 10% faster.
- **Feel** — hitstop (3–6 frames, longer on heavies and KOs), hit sparks, screen shake scaled to the move, block flash with chip damage, KO slow-motion and a "K.O.!" banner, round-win poses.
- **Economy** — round win +50 coins, perfect round +50, match win +100, all hype-multiplied. Between ladder fights the **Training Shop** sells damage (+8%), walk speed (+10%), max HP (+20), meter gain (+25%) and an Extra Continue — with owned levels and net payout shown (gross − spent).
- **Stages** — one lantern-festival sky-bridge with layered parallax (dusk sky, floating lanterns, distant rooftops, plank floor with reflections) that re-tints per rival.

## Files

- `game/index.html` — the page (canvas + one module script)
- `game/src/config.js` — constants, keys, tuning
- `game/src/fighters.js` — fighter definitions, moves, stats
- `game/src/combat.js` — hitboxes, hitstop, damage, meter, rounds
- `game/src/ai.js` — the five rival personalities
- `game/src/ladder.js` — campaign, coins, shop
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — WebAudio synth (no audio files)
- `game/src/render.js` — canvas drawing: fighters, stage, particles, HUD
- `game/src/shots.js` — deterministic staged scenes for the screenshots
- `game/src/main.js` — game loop, modes, state machine
- `main.ts` — hands the entry in (copies `game/` + `screenshots/`, writes `dossier.json`)

## Screenshots

`1-cover.jpg` — ladder round 2 vs Mirelle, mid-action. `2-boss.jpg` — Warden phase 2, EX fireball in flight. `3-shop.jpg` — the Training Shop between fights. `4-ko.jpg` — the K.O. moment. All four are real renders of this game's own code, staged deterministically with `?shot=<name>&seed=1`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=4g7knchf&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
