// Tiny WebAudio sound kit — every sound is synthesized, no audio files.
// A soft wooden step, a brass key chime, the carved door creaking open,
// a tar splash, and a little gamelan-flavoured arpeggio at the gapura.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function ensureContext() {
  if (!ctx) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    ctx = new AudioCtor();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, delay, length, type, volume, slideTo) {
  if (muted) return;
  const audio = ensureContext();
  if (!audio) return;
  const start = audio.currentTime + delay;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + length);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(gain).connect(audio.destination);
  osc.start(start);
  osc.stop(start + length + 0.02);
}

export function playEvent(name) {
  switch (name) {
    case 'step':
      tone(140 + Math.random() * 40, 0, 0.05, 'triangle', 0.015);
      break;
    case 'key':
      tone(1318, 0, 0.18, 'sine', 0.08);
      tone(1760, 0.09, 0.24, 'sine', 0.08);
      break;
    case 'firefly':
      tone(1046, 0, 0.14, 'sine', 0.06, 1568);
      break;
    case 'trap':
      tone(220, 0, 0.28, 'sawtooth', 0.07, 70);
      break;
    case 'locked':
      tone(196, 0, 0.12, 'square', 0.04);
      tone(185, 0.13, 0.16, 'square', 0.04);
      break;
    case 'door':
      tone(98, 0, 0.5, 'sawtooth', 0.05, 147);
      tone(587, 0.28, 0.3, 'sine', 0.07);
      tone(880, 0.4, 0.36, 'sine', 0.07);
      break;
    case 'exit': {
      const scale = [523, 587, 659, 784, 880, 1046];
      scale.forEach((freq, i) => tone(freq, i * 0.11, 0.4, 'triangle', 0.09));
      break;
    }
    case 'dark':
      tone(392, 0, 0.5, 'sine', 0.08, 196);
      tone(196, 0.4, 0.8, 'sine', 0.08, 98);
      break;
    case 'click':
      tone(880, 0, 0.06, 'sine', 0.05);
      break;
    default:
      break;
  }
}
