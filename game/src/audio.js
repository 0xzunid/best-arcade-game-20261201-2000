// Synthesized WebAudio sounds — no audio assets, no network. The context is
// created lazily on the first user gesture; every call is guarded so the
// game runs fine headless (screenshots, playtests) with no audio device.
let ctx = null;
let muted = false;

function ac() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  } catch {
    return null;
  }
}

export function unlockAudio() { ac(); }
export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  try {
    const t0 = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch { /* audio is decoration; never break the game */ }
}

function noise(dur, vol, lowpass) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  try {
    const t0 = c.currentTime;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(c.destination);
    src.start(t0);
  } catch { /* decoration only */ }
}

export const sfx = {
  shoot() { tone(880, 0.09, 'square', 0.05, 320); },
  hit() { noise(0.12, 0.12, 2400); tone(180, 0.1, 'sawtooth', 0.06, 70); },
  explode() { noise(0.35, 0.22, 900); tone(90, 0.3, 'sawtooth', 0.1, 30); },
  pickup(combo) {
    const base = 520 + Math.min(combo, 24) * 28;
    tone(base, 0.12, 'sine', 0.09, base * 1.5);
    tone(base * 2, 0.08, 'sine', 0.04);
  },
  powerup() { tone(392, 0.12, 'triangle', 0.1); setTimeout(() => tone(587, 0.14, 'triangle', 0.1), 90); setTimeout(() => tone(784, 0.2, 'triangle', 0.1), 180); },
  dash() { noise(0.14, 0.08, 3200); },
  hurt() { tone(220, 0.25, 'sawtooth', 0.14, 55); noise(0.2, 0.14, 1200); },
  wave() { tone(262, 0.16, 'triangle', 0.1); setTimeout(() => tone(392, 0.22, 'triangle', 0.1), 140); },
  gameover() { [330, 262, 196, 131].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.11), i * 170)); },
  win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.1), i * 130)); },
};
