// EMBERFIST — audio.js: all sound is synthesized with WebAudio, one job only.
// No audio files, no network. Every effect is a few oscillators + noise.
// The context is created on the first user gesture (browser autoplay rule).

let ctx = null;
let master = null;
let muted = false;

export function unlockAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);
  } catch { ctx = null; }
}

export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(master);
  o.start(t); o.stop(t + dur + 0.02);
}

function noise(dur, vol, filterFreq) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass'; f.frequency.value = filterFreq || 1200; f.Q.value = 0.8;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t);
}

// The fight's vocabulary: metal on metal, not bleeps.
export function sfxSwing() { noise(0.12, 0.25, 2400); }
export function sfxHit(power) {
  // power 0..1: light tap to heavy slam
  tone(180 + power * 60, 0.12, 'square', 0.25 + power * 0.3, 60);
  noise(0.1 + power * 0.08, 0.3 + power * 0.35, 900 + power * 900);
}
export function sfxBlock() { tone(1180, 0.08, 'square', 0.18, 900); noise(0.05, 0.15, 3200); }
export function sfxGuardBreak() { tone(520, 0.3, 'sawtooth', 0.3, 90); noise(0.25, 0.4, 1800); }
export function sfxJump() { tone(300, 0.1, 'sine', 0.12, 520); }
export function sfxDash() { noise(0.09, 0.2, 3000); }
export function sfxMolten() { tone(90, 0.5, 'sawtooth', 0.4, 40); noise(0.5, 0.5, 700); }
export function sfxKO() { tone(70, 0.7, 'sine', 0.5, 30); noise(0.6, 0.5, 400); }
export function sfxBell() { tone(880, 0.5, 'sine', 0.3); tone(1320, 0.4, 'sine', 0.15); }
export function sfxRoundWin() { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'triangle', 0.25), i * 90)); }
