// All sound is synthesized with WebAudio: no audio files, no network request.
// Punch thuds, kick booms, block clicks, fireball whooshes, the round bell and
// the KO boom plus a short win tune.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    try {
      const t0 = c.currentTime + when;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain).connect(c.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      // Sound is garnish: never let it break the game.
    }
  }

  function noise(dur, vol, when = 0, lowpass = null) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    try {
      const t0 = c.currentTime + when;
      const len = Math.floor(c.sampleRate * dur);
      const buffer = c.createBuffer(1, len, c.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource();
      const gain = c.createGain();
      src.buffer = buffer;
      gain.gain.value = vol;
      if (lowpass) {
        const filter = c.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = lowpass;
        src.connect(filter).connect(gain).connect(c.destination);
      } else {
        src.connect(gain).connect(c.destination);
      }
      src.start(t0);
    } catch {
      // See above.
    }
  }

  return {
    unlock() { ensure(); },
    get muted() { return muted; },
    toggleMute() { muted = !muted; return muted; },
    punch() { noise(0.09, 0.28, 0, 900); tone(180, 0.1, 'square', 0.16, 0, 70); },
    kick() { noise(0.14, 0.3, 0, 600); tone(120, 0.16, 'square', 0.2, 0, 55); },
    whiff() { noise(0.07, 0.08, 0, 1800); },
    block() { tone(1400, 0.06, 'square', 0.1); tone(900, 0.08, 'square', 0.08, 0.02); },
    jump() { tone(300, 0.14, 'sine', 0.1, 0, 640); },
    special() { tone(220, 0.35, 'sawtooth', 0.12, 0, 1400); noise(0.3, 0.12, 0, 2400); },
    fireHit() { noise(0.2, 0.25, 0, 1200); tone(90, 0.25, 'sawtooth', 0.16, 0, 45); },
    bell() { tone(1244, 0.5, 'sine', 0.18); tone(1866, 0.4, 'sine', 0.1, 0.02); },
    ko() { noise(0.5, 0.4, 0, 400); tone(70, 0.6, 'sine', 0.3, 0, 35); tone(55, 0.7, 'square', 0.12, 0.05, 30); },
    win() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.15, i * 0.14));
      tone(1318, 0.5, 'triangle', 0.14, 0.6);
    },
  };
}
