// Emberline 21 — tiny synthesized table sounds (card snap, hold thock,
// frost chime, emberline flourish). WebAudio only, no files, no network.
// Sound starts on the first user gesture; M mutes.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, start, length, type = 'sine', gain = 0.08) {
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  const t = ctx.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + length + 0.02);
}

export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

export function playSound(kind) {
  if (!ctx || muted) return;
  if (kind === 'click') { tone(700, 0, 0.06, 'triangle', 0.05); }
  else if (kind === 'draw') { tone(520, 0, 0.09, 'triangle', 0.06); tone(780, 0.05, 0.08, 'triangle', 0.05); }
  else if (kind === 'hold') { tone(180, 0, 0.16, 'sine', 0.12); }
  else if (kind === 'frost') { tone(1560, 0, 0.3, 'sine', 0.05); tone(2090, 0.08, 0.35, 'sine', 0.04); }
  else if (kind === 'scry') { tone(990, 0, 0.22, 'sine', 0.05); }
  else if (kind === 'trade') { tone(440, 0, 0.1, 'triangle', 0.06); tone(660, 0.09, 0.12, 'triangle', 0.06); }
  else if (kind === 'bust') { tone(220, 0, 0.35, 'sawtooth', 0.05); tone(147, 0.12, 0.45, 'sawtooth', 0.05); }
  else if (kind === 'emberline') {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.11, 0.4, 'triangle', 0.09));
  } else if (kind === 'win') {
    [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.13, 0.55, 'triangle', 0.09));
  } else if (kind === 'lose') {
    [392, 330, 262].forEach((f, i) => tone(f, i * 0.18, 0.5, 'sine', 0.08));
  }
}
