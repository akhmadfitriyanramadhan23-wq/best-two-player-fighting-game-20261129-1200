// audio.js — all sound is synthesized with WebAudio. No audio files.
// One job: punches, blocks, fire, bells and a bassline, from oscillators.
let ctx = null;
let muted = false;
let musicTimer = null;
let musicStep = 0;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch { ctx = null; }
}

export function isMuted() { return muted; }
export function toggleMute() {
  muted = !muted;
  if (muted) stopMusic();
  return muted;
}

function tone(freq, dur, type, gain, slideTo) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}

function noise(dur, gain, filterFreq, type = 'lowpass') {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = type; f.frequency.value = filterFreq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(ctx.destination);
  src.start(t0);
}

export const sfx = {
  punch(big) { noise(0.09, big ? 0.5 : 0.3, big ? 700 : 1200); tone(big ? 90 : 140, 0.1, 'square', 0.25, 50); },
  block() { tone(1200, 0.06, 'square', 0.12, 900); noise(0.05, 0.12, 4000, 'highpass'); },
  whoosh() { noise(0.14, 0.18, 900, 'bandpass'); },
  fireball() { noise(0.25, 0.22, 2400, 'bandpass'); tone(220, 0.2, 'sawtooth', 0.1, 90); },
  ko() { tone(196, 0.7, 'sine', 0.4, 98); tone(392, 0.5, 'triangle', 0.2, 196); noise(0.4, 0.2, 500); },
  bell() { tone(880, 0.5, 'sine', 0.25); tone(1320, 0.4, 'sine', 0.12); },
  round() { tone(660, 0.3, 'triangle', 0.25); },
  coin() { tone(990, 0.08, 'sine', 0.18); setTimeout(() => tone(1320, 0.12, 'sine', 0.18), 70); },
  jump() { tone(300, 0.12, 'sine', 0.1, 620); },
  burst() { tone(440, 0.5, 'sawtooth', 0.15, 880); noise(0.4, 0.15, 3000, 'highpass'); },
  click() { tone(700, 0.05, 'square', 0.1); },
};

// A simple bassline + pad loop for menus and the ladder. `hype` (0..1)
// raises the crowd murmur during fights.
const BASSLINE = [55, 0, 55, 65.4, 55, 0, 82.4, 73.4, 55, 0, 55, 65.4, 98, 82.4, 73.4, 65.4];
let crowdGain = null;
let crowdSrc = null;

export function startMusic() {
  if (!ctx || muted || musicTimer) return;
  musicStep = 0;
  musicTimer = setInterval(() => {
    if (muted || !ctx) return;
    const n = BASSLINE[musicStep % BASSLINE.length];
    if (n) tone(n, 0.42, 'triangle', 0.14);
    if (musicStep % 8 === 0) tone(220, 1.6, 'sine', 0.05);
    musicStep += 1;
  }, 260);
}

export function stopMusic() {
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  stopCrowd();
}

export function setCrowd(level) {
  if (!ctx || muted) { stopCrowd(); return; }
  if (level <= 0.02) { stopCrowd(); return; }
  if (!crowdSrc) {
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    crowdSrc = ctx.createBufferSource();
    crowdSrc.buffer = buf; crowdSrc.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 0.6;
    crowdGain = ctx.createGain();
    crowdGain.gain.value = 0;
    crowdSrc.connect(f).connect(crowdGain).connect(ctx.destination);
    crowdSrc.start();
  }
  crowdGain.gain.setTargetAtTime(0.02 + level * 0.1, ctx.currentTime, 0.4);
}

function stopCrowd() {
  if (crowdSrc) { try { crowdSrc.stop(); } catch { /* already stopped */ } crowdSrc = null; crowdGain = null; }
}
