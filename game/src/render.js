// render.js — everything drawn on the canvas: stage, fighters, particles,
// HUD and side panel, menus and shop. One job: turn game state into pixels.
// All art is procedural (no image assets); all text is drawn, never in images.
import { VIEW_W, VIEW_H, PANEL_X, ARENA, STAGE_TINTS, SHOP_ITEMS, ROUND_TIME } from './config.js';
import { FIGHTERS, LADDER } from './fighters.js';
import { PHASE } from './combat.js';

const TAU = Math.PI * 2;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', weight = 'bold', font = 'sans-serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function wrapText(ctx, s, x, y, maxW, size, color, lh) {
  ctx.fillStyle = color;
  ctx.font = `bold ${size}px sans-serif`;
  ctx.textAlign = 'left';
  const words = s.split(' ');
  let line = '', yy = y;
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, x, yy); line = w; yy += lh; }
    else line = test;
  }
  ctx.fillText(line, x, yy);
  return yy;
}

// ---------- stage ----------
function drawStage(ctx, game, t) {
  const tint = STAGE_TINTS[game.match ? game.match.tint : 0] || STAGE_TINTS[0];
  const fever = game.match && game.match.fever;
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, tint.sky[0]);
  g.addColorStop(0.55, tint.sky[1]);
  g.addColorStop(1, tint.sky[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Moon glow.
  const mg = ctx.createRadialGradient(820, 110, 10, 820, 110, 150);
  mg.addColorStop(0, 'rgba(255,240,200,0.9)');
  mg.addColorStop(0.25, 'rgba(255,220,150,0.35)');
  mg.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = mg;
  ctx.fillRect(620, -40, 400, 300);
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath(); ctx.arc(820, 110, 34, 0, TAU); ctx.fill();

  // Distant rooftops with lit windows.
  ctx.fillStyle = 'rgba(20,12,40,0.75)';
  const roofs = [[0, 430, 150, 60], [130, 400, 170, 90], [290, 440, 140, 50], [420, 405, 180, 85], [590, 438, 150, 52], [730, 410, 170, 80]];
  for (const [x, y, w, h] of roofs) {
    ctx.fillRect(x, y, w, VIEW_H - y);
    ctx.beginPath(); ctx.moveTo(x - 8, y); ctx.lineTo(x + w / 2, y - 26); ctx.lineTo(x + w + 8, y); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,214,120,0.85)';
  for (let i = 0; i < 26; i++) {
    const x = (i * 137) % 880 + 12, y = 420 + ((i * 61) % 120);
    if ((i * 7) % 3 === 0) ctx.fillRect(x, y, 7, 9);
  }

  // Lantern strings (two catenary rows).
  drawLanternString(ctx, 0, 150, 960, 210, t, tint.lantern, 9);
  drawLanternString(ctx, 40, 90, 900, 140, t + 2, tint.lantern, 7);

  // Floating lanterns drifting up.
  for (let i = 0; i < 10; i++) {
    const fx = ((i * 173 + 60) % 920) + Math.sin(t * 0.3 + i * 1.7) * 14;
    const fy = 300 + ((i * 97) % 180) - ((t * 6 + i * 40) % 60);
    drawLantern(ctx, fx, fy, 13 + (i % 3) * 3, tint.lantern, fever ? 1.6 : 1);
  }

  // Bridge floor: planks + reflection shimmer.
  ctx.fillStyle = '#3a2417';
  ctx.fillRect(0, ARENA.floorY, PANEL_X, VIEW_H - ARENA.floorY);
  ctx.fillStyle = '#4a2f1d';
  for (let i = 0; i < 12; i++) ctx.fillRect(0, ARENA.floorY + 6 + i * 13, PANEL_X, 5);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let x = 20; x < PANEL_X; x += 86) {
    ctx.beginPath(); ctx.moveTo(x, ARENA.floorY + 4); ctx.lineTo(x, VIEW_H); ctx.stroke();
  }
  // Floor line — high contrast so fighters read.
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(0, ARENA.floorY - 2, PANEL_X, 4);
  // Lantern reflections on the floor.
  ctx.fillStyle = tint.lantern;
  ctx.globalAlpha = 0.16;
  for (let i = 0; i < 8; i++) {
    const x = (i * 131 + 40) % 920;
    ctx.fillRect(x, ARENA.floorY + 12, 26, 60);
  }
  ctx.globalAlpha = 1;
}

function drawLanternString(ctx, x0, y0, x1, y1, t, color, n) {
  ctx.strokeStyle = 'rgba(30,16,8,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + 46, x1, y1);
  ctx.stroke();
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const x = x0 + (x1 - x0) * u;
    const y = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * (Math.max(y0, y1) + 46) + u * u * y1;
    drawLantern(ctx, x, y + 14 + Math.sin(t * 1.2 + i) * 2, 9, color, 1);
  }
}

function drawLantern(ctx, x, y, r, color, glow) {
  const g = ctx.createRadialGradient(x, y, 1, x, y, r * 2.4);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.globalAlpha = 0.5 * glow;
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r * 2.4, 0, TAU); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = color;
  rr(ctx, x - r * 0.7, y - r, r * 1.4, r * 2, r * 0.6);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,230,0.9)';
  ctx.fillRect(x - r * 0.35, y - r * 0.6, r * 0.7, r * 1.2);
  ctx.fillStyle = '#7a4a12';
  ctx.fillRect(x - r * 0.4, y - r - 3, r * 0.8, 3);
  ctx.fillRect(x - r * 0.4, y + r, r * 0.8, 3);
}

// ---------- fighters ----------
function drawFighter(ctx, f, t) {
  const def = f.def;
  const feetY = ARENA.floorY - f.y;
  const dir = f.facing;
  ctx.save();
  ctx.translate(f.x, feetY);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 34, 7, 0, 0, TAU);
  ctx.fill();
  if (f.state === 'down' || f.state === 'ko') { drawDown(ctx, f, dir); ctx.restore(); return; }

  const h = def.height;
  const bob = f.state === 'idle' ? Math.sin(t * 3 + f.slot * 2) * 2 : 0;
  const hipY = -36 + bob;
  const shoulderY = hipY - 46;
  const headY = shoulderY - 16;
  const walking = f.state === 'walk';
  const step = walking ? Math.sin(t * 14) * 10 : 0;

  // Burst aura.
  if (f.burstT > 0) {
    const g = ctx.createRadialGradient(0, -h / 2, 4, 0, -h / 2, 80);
    g.addColorStop(0, 'rgba(255,213,79,0.5)');
    g.addColorStop(1, 'rgba(255,213,79,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, -h / 2, 80, 0, TAU); ctx.fill();
  }

  const flash = f.flash > 0;
  const main = flash ? '#ffffff' : def.color;
  const dark = flash ? '#e8e8e8' : def.dark;
  const light = flash ? '#ffffff' : def.light;

  // Legs.
  ctx.strokeStyle = dark;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  const crouch = f.state === 'block' || f.moveName === 'sweep';
  const legSpread = crouch ? 16 : 10;
  ctx.beginPath();
  ctx.moveTo(0, hipY);
  ctx.lineTo(-legSpread + step, 0);
  ctx.moveTo(0, hipY);
  ctx.lineTo(legSpread - step, 0);
  ctx.stroke();

  // Torso.
  ctx.fillStyle = main;
  const torsoLean = f.state === 'hit' ? -dir * 8 : (f.moveName === 'heavy' ? dir * 6 : 0);
  rr(ctx, -17 + torsoLean * 0.4, shoulderY, 34, 48, 10);
  ctx.fill();
  ctx.fillStyle = dark;
  ctx.fillRect(-17 + torsoLean * 0.4, hipY - 6, 34, 7); // belt
  ctx.fillStyle = light;
  ctx.fillRect(-17 + torsoLean * 0.4, shoulderY + 4, 34, 5); // chest light

  // Back arm.
  ctx.strokeStyle = main;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-dir * 8, shoulderY + 8);
  ctx.lineTo(-dir * 20, shoulderY + 30 + bob);
  ctx.stroke();

  // Front arm — extended by attack pose, raised high in a win pose.
  const ext = attackExtension(f);
  let armLen = 16 + ext * 46;
  let armAngle = attackArmAngle(f);
  if (f.state === 'win') { armAngle = -1.5; armLen = 46; }
  const ax = dir * Math.cos(armAngle) * armLen;
  const ay = Math.sin(armAngle) * armLen;
  ctx.strokeStyle = light;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(dir * 10, shoulderY + 8);
  ctx.lineTo(dir * 10 + ax, shoulderY + 8 + ay);
  ctx.stroke();
  // Fist glow on heavy / projectile windup.
  if (ext > 0.4) {
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.arc(dir * 10 + ax, shoulderY + 8 + ay, 7 + ext * 4, 0, TAU);
    ctx.fill();
  }

  // Head + fighter-specific silhouette.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath(); ctx.arc(dir * 2, headY, 12, 0, TAU); ctx.fill();
  drawHeadgear(ctx, def, dir, headY, flash);
  // Eyes.
  ctx.fillStyle = '#1a1a1a';
  const eyeY = headY - 1;
  ctx.fillRect(dir * 4, eyeY, 3, 4);
  ctx.fillRect(dir * 9, eyeY, 3, 4);

  // Scarf for Gale, spikes for Pip, staff for Warden.
  if (def.id === 'gale') {
    ctx.strokeStyle = def.accent;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-dir * 6, shoulderY + 4);
    const wave = Math.sin(t * 5 + f.slot) * 6;
    ctx.quadraticCurveTo(-dir * 34, shoulderY + 2 + wave, -dir * 52, shoulderY + 10 + wave * 2);
    ctx.stroke();
  }
  if (def.id === 'pip') {
    ctx.fillStyle = def.accent;
    for (let i = 0; i < 3; i++) {
      const sx = -14 + i * 14;
      ctx.beginPath();
      ctx.moveTo(sx, shoulderY + 6);
      ctx.lineTo(sx + 5, shoulderY - 8);
      ctx.lineTo(sx + 10, shoulderY + 6);
      ctx.closePath(); ctx.fill();
    }
  }
  if (def.id === 'warden') {
    ctx.strokeStyle = '#8d6e00';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(dir * 20, shoulderY + 30);
    ctx.lineTo(dir * 26, shoulderY - 46);
    ctx.stroke();
    drawLantern(ctx, dir * 26, shoulderY - 52, 9, '#ffd94d', 1);
  }

  // Block shield.
  if (f.state === 'block' || f.blocking) {
    ctx.strokeStyle = 'rgba(159,216,255,0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(dir * 26, -h / 2, 34, -1.2, 1.2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(159,216,255,0.18)';
    ctx.beginPath();
    ctx.arc(dir * 26, -h / 2, 34, -1.2, 1.2);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function attackExtension(f) {
  if (f.state !== 'attack' || !f.move) return 0;
  const t = f.moveT * 60;
  const { startup, active, recovery } = f.move;
  if (t < startup) return (t / startup) * 0.6;
  if (t < startup + active) return 1;
  const rt = (t - startup - active) / recovery;
  return Math.max(0, 1 - rt);
}

function attackArmAngle(f) {
  if (!f.move) return 0;
  if (f.moveName === 'uppercut') return -1.2;
  if (f.moveName === 'sweep') return 0.5;
  if (f.moveName === 'projectile') return -0.15;
  if (f.moveName === 'heavy') return -0.35;
  return -0.05;
}

function drawHeadgear(ctx, def, dir, headY, flash) {
  const main = flash ? '#ffffff' : def.color;
  const dark = flash ? '#e8e8e8' : def.dark;
  ctx.fillStyle = main;
  switch (def.id) {
    case 'ember':
      // Flame hair.
      ctx.beginPath();
      ctx.moveTo(-11, headY - 6);
      ctx.quadraticCurveTo(-14, headY - 26, -4, headY - 18);
      ctx.quadraticCurveTo(0, headY - 30, 5, headY - 18);
      ctx.quadraticCurveTo(14, headY - 24, 11, headY - 6);
      ctx.closePath(); ctx.fill();
      break;
    case 'gale':
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.arc(0, headY - 4, 12, Math.PI, 0); ctx.fill();
      ctx.fillRect(-12, headY - 6, 24, 4);
      break;
    case 'pip':
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.arc(0, headY - 2, 13, Math.PI * 0.9, Math.PI * 2.1); ctx.fill();
      ctx.fillStyle = def.accent;
      ctx.beginPath(); ctx.moveTo(-6, headY - 12); ctx.lineTo(0, headY - 24); ctx.lineTo(6, headY - 12); ctx.closePath(); ctx.fill();
      break;
    case 'mirelle':
      ctx.fillStyle = '#7fb2ff';
      ctx.beginPath(); ctx.arc(0, headY - 3, 13, Math.PI, 0); ctx.fill();
      ctx.fillRect(-13, headY - 5, 26, 3);
      break;
    case 'cinder':
      ctx.fillStyle = '#ff8a5c';
      ctx.beginPath(); ctx.arc(0, headY - 4, 12, Math.PI, 0); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-8, headY - 10); ctx.lineTo(-2, headY - 22); ctx.lineTo(3, headY - 12); ctx.lineTo(8, headY - 20); ctx.lineTo(10, headY - 8); ctx.closePath(); ctx.fill();
      break;
    case 'tempest':
      ctx.fillStyle = dark;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 6 - 3, headY - 8);
        ctx.lineTo(i * 6, headY - 22 - Math.abs(i));
        ctx.lineTo(i * 6 + 3, headY - 8);
        ctx.closePath(); ctx.fill();
      }
      break;
    case 'warden':
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.arc(0, headY - 2, 13, Math.PI, 0); ctx.fill();
      ctx.fillRect(-16, headY - 8, 32, 5);
      ctx.fillRect(-9, headY - 22, 18, 15);
      break;
    default:
      ctx.beginPath(); ctx.arc(0, headY - 4, 12, Math.PI, 0); ctx.fill();
  }
}

function drawDown(ctx, f, dir) {
  const def = f.def;
  const flash = f.flash > 0;
  ctx.fillStyle = flash ? '#ffffff' : def.color;
  rr(ctx, -52, -16, 104, 26, 12);
  ctx.fill();
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath(); ctx.arc(dir * 58, -8, 11, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#1a1a1a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(dir * 54, -12); ctx.lineTo(dir * 60, -6);
  ctx.moveTo(dir * 60, -12); ctx.lineTo(dir * 54, -6);
  ctx.stroke();
  ctx.strokeStyle = flash ? '#e8e8e8' : def.dark;
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(-40, -2); ctx.lineTo(-58, 2); ctx.moveTo(40, -2); ctx.lineTo(58, 2); ctx.stroke();
}

// ---------- projectiles / particles / floats ----------
function drawProjectiles(ctx, m) {
  for (const p of m.projectiles) {
    const g = ctx.createRadialGradient(p.x, ARENA.floorY - p.y, 1, p.x, ARENA.floorY - p.y, p.radius * 3);
    g.addColorStop(0, p.color);
    g.addColorStop(1, 'rgba(255,180,80,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(p.x, ARENA.floorY - p.y, p.radius * 3, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff8e0';
    ctx.beginPath(); ctx.arc(p.x, ARENA.floorY - p.y, p.radius * 0.55, 0, TAU); ctx.fill();
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, ARENA.floorY - p.y, p.radius, 0, TAU); ctx.fill();
    if (p.ex) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p.x, ARENA.floorY - p.y, p.radius + 3, 0, TAU); ctx.stroke();
    }
  }
}

function drawParticles(ctx, m) {
  for (const p of m.particles) {
    const a = 1 - p.t / p.life;
    const y = ARENA.floorY - p.y;
    if (p.kind === 'spark') {
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = a;
      ctx.lineWidth = p.size;
      ctx.beginPath();
      ctx.moveTo(p.x, y);
      ctx.lineTo(p.x - (p.vx || 0) * 0.03, y + (p.vy || 0) * 0.03);
      ctx.stroke();
    } else if (p.kind === 'ember') {
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, y, p.size * a + 1, 0, TAU); ctx.fill();
    } else if (p.kind === 'block') {
      ctx.globalAlpha = a;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(p.x, y, p.size * (1 + (1 - a)), -1.1, 1.1); ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  for (const fl of m.floats) {
    ctx.globalAlpha = 1 - fl.t / fl.life;
    text(ctx, fl.text, fl.x, ARENA.floorY - fl.y, 20, fl.color, 'center');
  }
  ctx.globalAlpha = 1;
}

// ---------- HUD ----------
function healthBar(ctx, x, y, w, f, ghostHp, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, x - 2, y - 2, w + 4, 24, 6); ctx.fill();
  const frac = Math.max(0, f.hp / f.maxHp);
  const gfrac = Math.max(0, ghostHp / f.maxHp);
  // Ghost (delayed chip damage).
  ctx.fillStyle = '#e8e8e8';
  if (flip) ctx.fillRect(x + w - w * gfrac, y, w * gfrac, 20);
  else ctx.fillRect(x, y, w * gfrac, 20);
  // Health gradient.
  const g = ctx.createLinearGradient(x, y, x + w, y);
  if (frac > 0.5) { g.addColorStop(0, '#7ee081'); g.addColorStop(1, '#2f9e44'); }
  else if (frac > 0.25) { g.addColorStop(0, '#ffd54f'); g.addColorStop(1, '#f08c00'); }
  else { g.addColorStop(0, '#ff6b6b'); g.addColorStop(1, '#c92a2a'); }
  ctx.fillStyle = g;
  if (flip) ctx.fillRect(x + w - w * frac, y, w * frac, 20);
  else ctx.fillRect(x, y, w * frac, 20);
  // Meter (segmented).
  const segs = 10;
  const segW = (w - (segs - 1) * 3) / segs;
  for (let i = 0; i < segs; i++) {
    const sx = flip ? x + w - (i + 1) * segW - i * 3 : x + i * (segW + 3);
    const filled = f.meter >= (i + 1) * 10;
    ctx.fillStyle = filled ? (f.meter >= 50 ? '#ffd54f' : '#4dabf7') : 'rgba(255,255,255,0.14)';
    ctx.fillRect(sx, y + 28, segW, 7);
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = flip ? 'right' : 'left';
  ctx.fillText(f.burstT > 0 ? 'LANTERN BURST!' : `METER ${Math.floor(f.meter)}`, flip ? x + w : x, y + 48);
}

function drawHUD(ctx, game) {
  const m = game.match;
  if (!m) return;
  const [a, b] = m.fighters;
  // Ghost HP eases toward real HP.
  game.hudHp = game.hudHp || [a.hp, b.hp];
  game.hudHp[0] += (a.hp - game.hudHp[0]) * 0.06;
  game.hudHp[1] += (b.hp - game.hudHp[1]) * 0.06;

  text(ctx, a.def.name.toUpperCase(), 24, 26, 20, '#ffffff');
  text(ctx, b.def.name.toUpperCase(), 936, 26, 20, '#ffffff', 'right');
  healthBar(ctx, 24, 34, 420, a, game.hudHp[0], false);
  healthBar(ctx, 516, 34, 420, b, game.hudHp[1], true);
  // Round pips.
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = m.pips[0] > i ? '#ffd54f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(34 + i * 20, 88, 7, 0, TAU); ctx.fill();
    ctx.fillStyle = m.pips[1] > i ? '#ffd54f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(926 - i * 20, 88, 7, 0, TAU); ctx.fill();
  }
  // Timer.
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.beginPath(); ctx.arc(480, 52, 30, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(480, 52, 30, 0, TAU); ctx.stroke();
  text(ctx, String(Math.ceil(m.timer)), 480, 62, 30, m.timer <= 10 ? '#ff6b6b' : '#ffffff', 'center');

  // Banner.
  if (m.banner && m.phase === PHASE.ROUND_END) {
    const s = 1 + Math.max(0, 0.3 - m.phaseT) * 2;
    ctx.save();
    ctx.translate(480, 300);
    ctx.scale(s, s);
    ctx.globalAlpha = Math.min(1, m.phaseT * 4);
    text(ctx, m.banner, 0, 0, 64, '#ffd54f', 'center');
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 8;
    ctx.font = 'bold 64px sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeText(m.banner, 0, 0);
    text(ctx, m.banner, 0, 0, 64, '#ffd54f', 'center');
    ctx.restore();
  } else if (m.phase === PHASE.INTRO) {
    text(ctx, m.announcer, 480, 300, 44, '#ffffff', 'center');
  }

  // Announcer line under the arena.
  if (m.announcerT > 0 && m.announcer) {
    ctx.globalAlpha = Math.min(1, m.announcerT);
    text(ctx, m.announcer, 480, 640, 17, '#ffe9b0', 'center', 'bold italic');
    ctx.globalAlpha = 1;
  }
  drawSidePanel(ctx, game);
  drawBottomHints(ctx, game);
}

function drawSidePanel(ctx, game) {
  const m = game.match;
  const L = game.ladder;
  ctx.fillStyle = 'rgba(12,8,28,0.92)';
  ctx.fillRect(PANEL_X, 0, VIEW_W - PANEL_X, VIEW_H);
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(PANEL_X, 0, 3, VIEW_H);
  let y = 28;
  text(ctx, 'ARCADE LADDER', PANEL_X + 18, y, 16, '#ffd54f');
  y += 8;
  // Roster rows.
  LADDER.forEach((id, i) => {
    const def = FIGHTERS[id];
    const beaten = L ? L.beaten[i] : false;
    const current = L ? i === L.index : i === 0;
    const locked = !beaten && !current;
    const ry = y + 14 + i * 44;
    ctx.fillStyle = current ? 'rgba(255,213,79,0.16)' : 'rgba(255,255,255,0.04)';
    rr(ctx, PANEL_X + 10, ry - 20, 300, 38, 6); ctx.fill();
    ctx.fillStyle = def.color;
    ctx.beginPath(); ctx.arc(PANEL_X + 32, ry - 1, 13, 0, TAU); ctx.fill();
    text(ctx, def.name[0], PANEL_X + 32, ry + 4, 15, '#1a1a1a', 'center');
    text(ctx, `${i + 1}. ${def.name}`, PANEL_X + 54, ry - 2, 14, locked ? '#8a8a9a' : '#ffffff');
    text(ctx, def.title, PANEL_X + 54, ry + 14, 11, '#b9b9c9');
    text(ctx, beaten ? 'DONE' : current ? 'NOW' : 'LOCKED', PANEL_X + 296, ry + 3, 12, beaten ? '#7ee081' : current ? '#ffd54f' : '#8a8a9a', 'right');
  });
  y += 14 + LADDER.length * 44 + 8;
  // Coins + hype.
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  rr(ctx, PANEL_X + 10, y, 300, 58, 6); ctx.fill();
  text(ctx, `COINS  ${L ? L.coins : 0}`, PANEL_X + 22, y + 24, 18, '#ffd54f');
  const hype = m ? m.hype : (L ? L.hype : 0);
  const mult = (1 + hype / 100).toFixed(1);
  text(ctx, `HYPE x${mult}${m && m.fever ? '  FEVER!' : ''}`, PANEL_X + 22, y + 48, 14, '#ff9a3d');
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(PANEL_X + 170, y + 14, 128, 10);
  ctx.fillStyle = '#ff9a3d';
  ctx.fillRect(PANEL_X + 170, y + 14, 128 * (hype / 100), 10);
  y += 70;
  // Move list.
  text(ctx, 'MOVES — P1 / P2', PANEL_X + 18, y, 13, '#9fd8ff');
  y += 20;
  const moves = [
    ['Jab', 'F / ,'], ['Heavy', 'G / .'], ['Fireball', 'H / /'],
    ['Dash', 'V / RShift'], ['Throw', 'B / M'], ['Burst', 'C / N'],
    ['Fwd strike', 'F + fwd'], ['Uppercut', 'G + up'], ['Sweep', 'F + down'],
  ];
  moves.forEach(([name, keys], i) => {
    const my = y + i * 17;
    text(ctx, name, PANEL_X + 18, my, 12, '#d8d8e8');
    text(ctx, keys, PANEL_X + 296, my, 12, '#ffffff', 'right');
  });
  y += moves.length * 17 + 12;
  // Rival tip.
  if (L) {
    const def = FIGHTERS[LADDER[L.index]];
    text(ctx, 'RIVAL TIP', PANEL_X + 18, y, 13, '#9fd8ff');
    y += 16;
    const tip = (def && def.id && { pip: 'His arms are long — bait the heavy, then dash in.', mirelle: 'She dashes in and out — hold ground and sweep.', cinder: 'He throws fire and punishes jumps — walk in and block.', tempest: 'Relentless pressure — uppercut him out of the air.', warden: 'Below 40% HP he sweeps wide — jump the lantern arc.' })[def.id] || '';
    wrapText(ctx, tip, PANEL_X + 18, y, 284, 12, '#ffe9b0', 16);
    y += 40;
  }
  // Training frame data.
  if (game.mode === 'training' && m && m.lastMove) {
    text(ctx, 'FRAME DATA', PANEL_X + 18, y, 13, '#9fd8ff');
    y += 18;
    const lm = m.lastMove;
    text(ctx, `${lm.fighter} ${lm.name}`, PANEL_X + 18, y, 13, '#ffffff');
    y += 16;
    text(ctx, `startup ${lm.startup} · active ${lm.active} · recovery ${lm.recovery}`, PANEL_X + 18, y, 12, '#d8d8e8');
    y += 22;
    text(ctx, `Dummy: ${game.dummyMode || 'stand'}  (1/2/3 to change)`, PANEL_X + 18, y, 12, '#b9b9c9');
  }
  // Score.
  if (m) {
    text(ctx, `MATCH  ${m.pips[0]}–${m.pips[1]}   ·   ROUND ${m.round}`, PANEL_X + 18, VIEW_H - 84, 13, '#ffffff');
    text(ctx, `Coins this session: ${L ? L.coinsGross : 0}  ·  Spent: ${L ? L.coinsSpent : 0}`, PANEL_X + 18, VIEW_H - 62, 12, '#b9b9c9');
  }
  text(ctx, 'P pause · R restart · 0 mute', PANEL_X + 18, VIEW_H - 34, 12, '#8a8a9a');
}

function drawBottomHints(ctx, game) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(0, VIEW_H - 26, PANEL_X, 26);
  text(ctx, 'P1: A/D move · W jump · S block · F jab · G heavy · H fireball · V dash · B throw · C burst', 14, VIEW_H - 9, 12, '#d8d8e8');
}

// ---------- screens ----------
function drawMenu(ctx, game, t) {
  drawStage(ctx, game, t);
  ctx.fillStyle = 'rgba(10,6,24,0.55)';
  ctx.fillRect(0, 0, PANEL_X, VIEW_H);
  text(ctx, 'EMBER & GALE', 480, 170, 64, '#ffd54f', 'center');
  text(ctx, 'DUEL OF THE LAST LANTERNS', 480, 205, 22, '#ffffff', 'center');
  text(ctx, 'Two lantern-keepers. One festival. Five rivals stand between you and the Last Lantern.', 480, 240, 15, '#ffe9b0', 'center', 'normal italic');
  const items = [
    ['1', 'ARCADE LADDER', 'Fight 5 named rivals — Pip, Mirelle, Cinder, Tempest, Warden'],
    ['2', 'VERSUS — 2 PLAYERS', 'Same keyboard, best of 3 rounds'],
    ['3', 'VERSUS CPU', 'Pick any rival as your opponent'],
    ['4', 'TRAINING', 'Dummy + frame data — learn every move'],
  ];
  items.forEach(([key, title, sub], i) => {
    const y = 300 + i * 62;
    const hover = game.menuHover === i;
    ctx.fillStyle = hover ? 'rgba(255,213,79,0.18)' : 'rgba(255,255,255,0.05)';
    rr(ctx, 180, y - 26, 600, 50, 8); ctx.fill();
    ctx.strokeStyle = hover ? '#ffd54f' : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 2;
    rr(ctx, 180, y - 26, 600, 50, 8); ctx.stroke();
    text(ctx, key, 206, y + 6, 20, '#ffd54f');
    text(ctx, title, 240, y + 2, 19, '#ffffff');
    text(ctx, sub, 240, y + 22, 12, '#b9b9c9');
  });
  text(ctx, 'Click a mode or press 1–4 · Mute: 0', 480, 580, 14, '#d8d8e8', 'center');
  // Flanking fighters.
  drawFighter(ctx, { ...game.menuFighterA, x: 120, y: 0, facing: 1, state: 'idle', stateT: 0, burstT: 0, flash: 0, move: null, moveName: '', moveT: 0, slot: 0 }, t);
  drawFighter(ctx, { ...game.menuFighterB, x: 840, y: 0, facing: -1, state: 'idle', stateT: 0, burstT: 0, flash: 0, move: null, moveName: '', moveT: 0, slot: 1 }, t);
  drawSidePanelMenu(ctx, game);
}

function drawSidePanelMenu(ctx, game) {
  ctx.fillStyle = 'rgba(12,8,28,0.92)';
  ctx.fillRect(PANEL_X, 0, VIEW_W - PANEL_X, VIEW_H);
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(PANEL_X, 0, 3, VIEW_H);
  let y = 30;
  text(ctx, 'THE FESTIVAL', PANEL_X + 18, y, 16, '#ffd54f');
  y += 26;
  const lines = [
    'Five rivals guard the Last Lantern.',
    'Win rounds to earn coins; spend them',
    'in the Training Shop between fights.',
    '',
    'Hype multiplies your coins (up to x2).',
    'At max hype the lanterns flare — FEVER.',
    '',
    'Meter builds as you fight. Spend it on',
    'EX fireballs (half meter) or a Lantern',
    'Burst (full meter): +15% speed & damage.',
    '',
    'Every move has its own reach and',
    'recovery. Learn the match-up. Read',
    'your opponent. Take the lantern.',
  ];
  for (const line of lines) { text(ctx, line, PANEL_X + 18, y, 13, '#d8d8e8', 'left', 'normal'); y += 20; }
  y += 10;
  text(ctx, 'CONTROLS', PANEL_X + 18, y, 13, '#9fd8ff');
  y += 20;
  const ctrls = ['P1: A/D move · W jump · S block', 'F jab · G heavy · H fireball', 'V dash · B throw · C burst', 'P2: Arrows · , . / · RShift · M · N'];
  for (const c of ctrls) { text(ctx, c, PANEL_X + 18, y, 12, '#b9b9c9', 'left', 'normal'); y += 18; }
}

function drawSelect(ctx, game) {
  drawStage(ctx, game, game.t);
  ctx.fillStyle = 'rgba(10,6,24,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const title = game.selectFor === 'p2' ? 'PLAYER 2 — CHOOSE YOUR KEEPER'
    : game.selectFor === 'cpu' ? 'CHOOSE THE CPU RIVAL'
    : 'CHOOSE YOUR KEEPER';
  text(ctx, title, 480, 110, 34, '#ffffff', 'center');
  const cards = game.selectCards || [{ id: 'ember' }, { id: 'gale' }];
  const n = cards.length;
  const cw = Math.min(270, (920 - (n - 1) * 12) / n);
  const totalW = n * cw + (n - 1) * 12;
  const x0 = (960 - totalW) / 2;
  game.selectLayout = cards.map((c, i) => ({ id: c.id, x: x0 + i * (cw + 12), y: 150, w: cw, h: 380 }));
  for (const lay of game.selectLayout) {
    const def = FIGHTERS[lay.id];
    const hover = game.selectHover === lay.id;
    const cx = lay.x + cw / 2;
    ctx.fillStyle = hover ? 'rgba(255,213,79,0.16)' : 'rgba(255,255,255,0.05)';
    rr(ctx, lay.x, 150, cw, 380, 12); ctx.fill();
    ctx.strokeStyle = hover ? def.color : 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 3;
    rr(ctx, lay.x, 150, cw, 380, 12); ctx.stroke();
    // Portrait: big fighter drawn on the card.
    const fake = { def, defId: lay.id, x: cx, y: 0, facing: 1, state: 'idle', stateT: 0, burstT: 0, flash: 0, move: null, moveName: '', moveT: 0, slot: 0 };
    ctx.save();
    ctx.translate(0, -140);
    drawFighter(ctx, fake, game.t);
    ctx.restore();
    // Name, shrunk to fit the card.
    let nameSize = cw > 220 ? 26 : 19;
    ctx.font = `bold ${nameSize}px sans-serif`;
    while (nameSize > 11 && ctx.measureText(def.name.toUpperCase()).width > cw - 16) {
      nameSize -= 1;
      ctx.font = `bold ${nameSize}px sans-serif`;
    }
    text(ctx, def.name.toUpperCase(), cx, 400, nameSize, def.color, 'center');
    text(ctx, def.title, cx, 426, cw > 220 ? 15 : 12, '#ffffff', 'center');
    // Narrow cards skip the tagline so the stat bars never overlap it.
    let statsY = 496;
    if (cw > 220) {
      wrapText(ctx, def.tagline, lay.x + 16, 452, cw - 32, 13, '#d8d8e8', 17);
    } else {
      statsY = 456;
    }
    // Stat bars.
    const stats = [['Speed', def.speed / 340], ['Power', def.damageMul / 1.15], ['Reach', def.reach / 1.35]];
    stats.forEach(([label, v], i) => {
      const sy = statsY + i * 20;
      text(ctx, label, lay.x + 16, sy, 12, '#b9b9c9');
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.fillRect(lay.x + 70, sy - 10, cw - 86, 8);
      ctx.fillStyle = def.color;
      ctx.fillRect(lay.x + 70, sy - 10, (cw - 86) * Math.min(1, v), 8);
    });
  }
  const hint = game.selectCards
    ? 'Click a rival, or press 1–5'
    : 'Click a card, or press F for Ember / G for Gale';
  text(ctx, hint, 480, 580, 14, '#d8d8e8', 'center');
  drawSidePanelMenu(ctx, game);
}

function drawShop(ctx, game) {
  const L = game.ladder;
  drawStage(ctx, game, game.t);
  ctx.fillStyle = 'rgba(10,6,24,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'TRAINING SHOP', 480, 90, 36, '#ffd54f', 'center');
  text(ctx, `You beat ${FIGHTERS[LADDER[L.index - 1]] ? FIGHTERS[LADDER[L.index - 1]].name : 'a rival'} — spend your coins before the next fight.`, 480, 122, 15, '#ffe9b0', 'center', 'normal italic');
  text(ctx, `COINS: ${L.coins}`, 480, 158, 24, '#ffd54f', 'center');
  SHOP_ITEMS.forEach((item, i) => {
    const y = 190 + i * 74;
    const lvl = L.upgrades[item.id] || 0;
    const maxed = lvl >= item.max;
    const afford = L.coins >= item.cost && !maxed;
    const hover = game.shopHover === item.id;
    ctx.fillStyle = hover && afford ? 'rgba(255,213,79,0.16)' : 'rgba(255,255,255,0.05)';
    rr(ctx, 130, y, 700, 62, 8); ctx.fill();
    ctx.strokeStyle = afford ? '#ffd54f' : 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 2;
    rr(ctx, 130, y, 700, 62, 8); ctx.stroke();
    text(ctx, item.name, 152, y + 26, 19, '#ffffff');
    text(ctx, item.desc, 152, y + 48, 13, '#b9b9c9');
    text(ctx, `Lv ${lvl}/${item.max}`, 640, y + 26, 15, '#9fd8ff', 'right');
    text(ctx, maxed ? 'MAXED' : `${item.cost} coins`, 790, y + 26, 18, maxed ? '#7ee081' : afford ? '#ffd54f' : '#8a8a9a', 'right');
  });
  const by = 190 + SHOP_ITEMS.length * 74 + 16;
  ctx.fillStyle = 'rgba(255,213,79,0.9)';
  rr(ctx, 250, by, 460, 52, 10); ctx.fill();
  text(ctx, `CONTINUE — NEXT RIVAL: ${FIGHTERS[LADDER[L.index]] ? FIGHTERS[LADDER[L.index]].name.toUpperCase() : 'CHAMPION'}`, 480, by + 33, 16, '#1a1a1a', 'center');
  text(ctx, `Gross earned ${L.coinsGross} · Spent ${L.coinsSpent} · Net ${L.coinsGross - L.coinsSpent}`, 480, by + 84, 13, '#b9b9c9', 'center');
  // Side panel: ladder state.
  ctx.fillStyle = 'rgba(12,8,28,0.92)';
  ctx.fillRect(PANEL_X, 0, VIEW_W - PANEL_X, VIEW_H);
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(PANEL_X, 0, 3, VIEW_H);
  let y = 30;
  text(ctx, 'ARCADE LADDER', PANEL_X + 18, y, 16, '#ffd54f');
  y += 8;
  LADDER.forEach((id, i) => {
    const def = FIGHTERS[id];
    const beaten = L.beaten[i];
    const current = i === L.index;
    const ry = y + 14 + i * 44;
    ctx.fillStyle = current ? 'rgba(255,213,79,0.16)' : 'rgba(255,255,255,0.04)';
    rr(ctx, PANEL_X + 10, ry - 20, 300, 38, 6); ctx.fill();
    ctx.fillStyle = def.color;
    ctx.beginPath(); ctx.arc(PANEL_X + 32, ry - 1, 13, 0, TAU); ctx.fill();
    text(ctx, def.name[0], PANEL_X + 32, ry + 4, 15, '#1a1a1a', 'center');
    text(ctx, `${i + 1}. ${def.name}`, PANEL_X + 54, ry - 2, 14, '#ffffff');
    text(ctx, def.title, PANEL_X + 54, ry + 14, 11, '#b9b9c9');
    text(ctx, beaten ? 'DONE' : current ? 'NEXT' : 'LOCKED', PANEL_X + 296, ry + 3, 12, beaten ? '#7ee081' : current ? '#ffd54f' : '#8a8a9a', 'right');
  });
}

function drawOver(ctx, game) {
  const o = game.over;
  drawStage(ctx, game, game.t);
  ctx.fillStyle = 'rgba(10,6,24,0.7)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, o.title, 480, 220, 52, o.win ? '#ffd54f' : '#ff6b6b', 'center');
  text(ctx, o.sub, 480, 262, 18, '#ffffff', 'center', 'normal');
  text(ctx, o.detail, 480, 300, 15, '#ffe9b0', 'center', 'normal italic');
  text(ctx, 'Press Enter or click to return to the menu', 480, 380, 15, '#d8d8e8', 'center');
  drawSidePanelMenu(ctx, game);
}

function drawPause(ctx, game) {
  ctx.fillStyle = 'rgba(8,4,20,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'PAUSED', 480, 300, 48, '#ffffff', 'center');
  text(ctx, 'P resume · R restart round · Esc menu', 480, 340, 16, '#d8d8e8', 'center');
}

// ---------- entry point ----------
export function drawGame(ctx, game, t) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (game.mode === 'menu') { drawMenu(ctx, game, t); return; }
  if (game.mode === 'select') { drawSelect(ctx, game); return; }
  if (game.mode === 'shop') { drawShop(ctx, game); return; }
  if (game.mode === 'over') { drawOver(ctx, game); return; }
  // fight / training
  const m = game.match;
  drawStage(ctx, game, t);
  if (m) {
    ctx.save();
    if (m.shake > 0) ctx.translate((Math.random() - 0.5) * m.shake, (Math.random() - 0.5) * m.shake);
    for (const f of m.fighters) drawFighter(ctx, f, t);
    drawProjectiles(ctx, m);
    drawParticles(ctx, m);
    ctx.restore();
    drawHUD(ctx, game);
  }
  if (game.paused) drawPause(ctx, game);
  if (game.mode === 'training' && m) {
    text(ctx, 'TRAINING — dummy: ' + (game.dummyMode || 'stand') + '  ·  1 stand · 2 block · 3 jump · 4 walk', 480, 700, 13, '#9fd8ff', 'center');
  }
}

export { ROUND_TIME };
