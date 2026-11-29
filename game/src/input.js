// input.js — keyboard and mouse input, resolved into per-player intents.
// One job: keys in, fight intents out. combat.js decides what they do.
import { KEYS } from './config.js';

export function newInput() {
  return {
    keys: new Set(), // currently held event.codes
    pressed: new Set(), // codes pressed since last consume
    mouse: { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 },
    gamepadSeen: false,
  };
}

export function attachInput(input, canvas) {
  window.addEventListener('keydown', (e) => {
    if (GAME_KEYS.has(e.code)) e.preventDefault();
    if (!e.repeat) input.pressed.add(e.code);
    input.keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.code));
  window.addEventListener('blur', () => input.keys.clear());
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    input.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.clickX = (e.clientX - r.left) * (canvas.width / r.width);
    input.mouse.clickY = (e.clientY - r.top) * (canvas.height / r.height);
    input.mouse.clicked = true;
  });
}

// Every code that must never scroll the page.
const GAME_KEYS = new Set([
  ...Object.values(KEYS.p1), ...Object.values(KEYS.p2),
  KEYS.pause, KEYS.restart, KEYS.menu, KEYS.mute,
  'Space', 'Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
]);

// Build one player's intent from the keyboard state.
// `foeDir` is +1 when the foe is to the right, -1 to the left.
export function playerIntent(input, map, foeDir, fighter) {
  const k = input.keys;
  const p = input.pressed;
  const toward = foeDir > 0 ? map.right : map.left;
  const away = foeDir > 0 ? map.left : map.right;
  const jab = p.has(map.jab);
  const heavy = p.has(map.heavy);
  const down = k.has(map.block);
  const up = k.has(map.jump);
  const attackPressed = jab || heavy || p.has(map.special) || p.has(map.throw);
  const intent = {
    left: k.has(map.left), right: k.has(map.right),
    jump: p.has(map.jump),
    // Block is suppressed on the exact tick an attack is pressed (so
    // down+jab reads as a sweep, not a block).
    block: down && !attackPressed,
    jab: false, heavy: false, special: p.has(map.special),
    dash: p.has(map.dash), dashDir: 0,
    throw: p.has(map.throw), burst: p.has(map.burst),
    forward: false, uppercut: false, sweep: false,
  };
  if (intent.dash) intent.dashDir = k.has(away) ? -foeDir : foeDir;
  if (jab) {
    if (down) intent.sweep = true;
    else if (k.has(toward)) intent.forward = true;
    else intent.jab = true;
  }
  if (heavy) {
    if (up) intent.uppercut = true;
    else intent.heavy = true;
  }
  if (!fighter.onGround && jab) intent.jab = true; // air attack
  return intent;
}

// Menu helpers.
export function wasPressed(input, code) { return input.pressed.has(code); }
export function consumeClick(input) {
  if (!input.mouse.clicked) return null;
  input.mouse.clicked = false;
  return { x: input.mouse.clickX, y: input.mouse.clickY };
}
export function endFrame(input) { input.pressed.clear(); }
