// Emberlight Expedition — WebAudio bleeps. No audio files, no network.

let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch (e) {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, vol, when = 0) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol || 0.08, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const sfx = {
  setMuted(m) { muted = m; },
  isMuted() { return muted; },
  click() { tone(660, 0.07, 'triangle', 0.05); },
  travel() { tone(220, 0.35, 'sawtooth', 0.04); tone(330, 0.3, 'sine', 0.05, 0.08); },
  arrive() { tone(523, 0.18, 'sine', 0.06); tone(784, 0.25, 'sine', 0.06, 0.12); },
  scan() { tone(880, 0.12, 'sine', 0.05); tone(1174, 0.12, 'sine', 0.05, 0.1); },
  glyph(i) { tone(440 + i * 90, 0.16, 'sine', 0.09); },
  wrong() { tone(160, 0.25, 'square', 0.05); },
  decode() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.2, 'sine', 0.07, i * 0.09)); },
  link() { tone(392, 0.2, 'triangle', 0.07); tone(587, 0.3, 'triangle', 0.07, 0.12); },
  event() { tone(311, 0.2, 'triangle', 0.06); tone(233, 0.3, 'triangle', 0.06, 0.15); },
  buy() { tone(740, 0.12, 'sine', 0.06); tone(988, 0.2, 'sine', 0.06, 0.08); },
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.35, 'sine', 0.08, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'sine', 0.06, i * 0.16)); },
};
