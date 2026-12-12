// Tiny Web Audio sounds. No audio files, nothing loud.

let ctx = null;
let enabled = true;

export function setSoundEnabled(on) { enabled = !!on; }
export function isSoundEnabled() { return enabled; }

/** Call from a user gesture so browsers allow audio. */
export function unlockAudio() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
  } catch (_) { ctx = null; }
}

function tone(freq, { at = 0, dur = 0.12, type = 'sine', vol = 0.07, slide = 0 } = {}) {
  if (!enabled || !ctx) return;
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

const SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5]; // C major pentatonic-ish

export const sfx = {
  pop: () => tone(SCALE[Math.floor(Math.random() * SCALE.length)], { dur: 0.1, slide: 120 }),
  tool: () => { tone(660, { dur: 0.08 }); tone(990, { at: 0.06, dur: 0.1 }); },
  stamp: () => tone(392, { dur: 0.14, type: 'triangle', slide: 200 }),
  chime: () => SCALE.forEach((f, i) => tone(f, { at: i * 0.05, dur: 0.18, vol: 0.05 })),
  soft: () => tone(440 + Math.random() * 220, { dur: 0.08, vol: 0.04 }),
  wrong: () => tone(220, { dur: 0.18, type: 'triangle', slide: -60 }),
  unlock: () => { tone(523, { dur: 0.1 }); tone(784, { at: 0.08, dur: 0.14 }); }
};
