// audio.js — tiny synthesised sounds for Kata Tangga.
//
// No audio files: every sound is a short WebAudio oscillator burst, made
// on demand. The context is created on the first user gesture (browsers
// refuse audio before one), and every call is safe when sound is off.

let ctx = null;
let muted = false;

/** Call once from a user gesture so the browser allows sound. */
export function unlockAudio() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

/** Mute / unmute every sound. Returns the new muted state. */
export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, gain, when = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

/** A soft key click. */
export function playClick() {
  tone(620, 0.06, 'triangle', 0.08);
}

/** A bright two-note chime for a good step. */
export function playGood() {
  tone(523.25, 0.12, 'sine', 0.14);
  tone(783.99, 0.18, 'sine', 0.14, 0.09);
}

/** A low buzz for a rejected word. */
export function playBad() {
  tone(160, 0.18, 'sawtooth', 0.07);
  tone(120, 0.22, 'sawtooth', 0.06, 0.05);
}

/** A rising arpeggio when a ladder is finished. */
export function playWin() {
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
    tone(f, 0.22, 'triangle', 0.13, i * 0.11),
  );
}

/** A single tick when the clock runs low. */
export function playTick() {
  tone(880, 0.05, 'square', 0.04);
}
