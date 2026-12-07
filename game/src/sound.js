// TIDEBREAK CUP — sound synthesis.
// One job: every sound the game makes, synthesised live with Web Audio.
// No audio files, no network. The context starts on the first user
// gesture, so headless runs stay silent and real browsers stay quiet
// until the player kicks off.

let audioCtx = null;
let masterGain = null;

export function ensureAudio() {
  if (audioCtx) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return true;
  }
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return false;
    audioCtx = new Ctor();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.5;
    masterGain.connect(audioCtx.destination);
    return true;
  } catch (err) {
    return false;
  }
}

function tone(freq, dur, type, volume, slideTo) {
  if (!audioCtx || !masterGain) return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
  gain.gain.setValueAtTime(volume || 0.25, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  osc.connect(gain);
  gain.connect(masterGain);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

function noiseBurst(dur, volume, filterFreq) {
  if (!audioCtx || !masterGain) return;
  const now = audioCtx.currentTime;
  const len = Math.max(1, Math.floor(audioCtx.sampleRate * dur));
  const buffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = audioCtx.createBufferSource();
  src.buffer = buffer;
  const filter = audioCtx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq || 1200;
  filter.Q.value = 0.6;
  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(volume || 0.3, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);
  src.start(now);
  src.stop(now + dur);
}

export const Sound = {
  kick(power) {
    tone(150 + (power || 0) * 60, 0.09, 'sine', 0.35, 60);
    noiseBurst(0.06, 0.2, 900);
  },
  pass() {
    tone(220, 0.07, 'triangle', 0.22, 160);
  },
  whistle(times) {
    const count = times || 1;
    for (let i = 0; i < count; i++) {
      setTimeout(() => tone(2350, 0.28, 'square', 0.12), i * 320);
    }
  },
  cheer() {
    noiseBurst(1.4, 0.35, 1000);
    noiseBurst(1.1, 0.25, 1600);
    tone(523, 0.5, 'triangle', 0.08, 784);
  },
  horn() {
    tone(196, 0.9, 'sawtooth', 0.22, 196);
    tone(294, 0.9, 'sawtooth', 0.18, 294);
    tone(392, 0.7, 'sawtooth', 0.12, 392);
  },
  click() {
    tone(660, 0.05, 'triangle', 0.18);
  },
  bounce() {
    tone(120, 0.05, 'sine', 0.12, 70);
  },
};

