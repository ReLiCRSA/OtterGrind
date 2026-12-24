/* ============================================================
 * Otter Grind — synthesized sound effects + announcer voice.
 * No audio files: everything is generated with Web Audio,
 * and "GAME OVER" / round calls use browser speech synthesis.
 * ============================================================ */

class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  tone({ freq = 440, to = null, dur = 0.15, type = 'square', vol = 0.15, delay = 0 }) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (to !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise({ dur = 0.2, vol = 0.2, freq = 800, type = 'lowpass', delay = 0 }) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t0);
  }

  /* --- game events --- */
  jump() {
    this.tone({ freq: 320, to: 660, dur: 0.18, type: 'square', vol: 0.11 });
    this.noise({ dur: 0.1, vol: 0.04, freq: 1400, type: 'highpass' });
  }
  land() {
    this.tone({ freq: 150, to: 55, dur: 0.12, type: 'sine', vol: 0.16 });
  }
  duck() {
    this.noise({ dur: 0.16, vol: 0.07, freq: 500 });
  }
  pickup() {
    this.tone({ freq: 880, dur: 0.06, type: 'square', vol: 0.07 });
    this.tone({ freq: 1318, dur: 0.09, type: 'square', vol: 0.07, delay: 0.05 });
  }
  powerup() {
    [523, 659, 784, 1047].forEach((f, i) =>
      this.tone({ freq: f, dur: 0.1, type: 'triangle', vol: 0.12, delay: i * 0.07 })
    );
  }
  shieldBreak() {
    this.noise({ dur: 0.25, vol: 0.2, freq: 900 });
    this.tone({ freq: 600, to: 120, dur: 0.3, type: 'sawtooth', vol: 0.12 });
  }
  crash() {
    this.noise({ dur: 0.5, vol: 0.3, freq: 700 });
    this.tone({ freq: 220, to: 40, dur: 0.6, type: 'square', vol: 0.16 });
    this.tone({ freq: 110, to: 30, dur: 0.8, type: 'sawtooth', vol: 0.13, delay: 0.05 });
  }
  round() {
    [392, 523, 659, 784].forEach((f, i) =>
      this.tone({ freq: f, dur: 0.12, type: 'square', vol: 0.1, delay: i * 0.09 })
    );
  }
  uiSelect() {
    this.tone({ freq: 660, dur: 0.07, type: 'square', vol: 0.08 });
  }
  shoot() {
    this.tone({ freq: 980, to: 170, dur: 0.13, type: 'sawtooth', vol: 0.15 });
    this.noise({ dur: 0.07, vol: 0.09, freq: 2600, type: 'highpass' });
  }
  rocket() {
    // heavier launch: deep whoosh + ignition noise
    this.tone({ freq: 420, to: 70, dur: 0.28, type: 'sawtooth', vol: 0.16 });
    this.noise({ dur: 0.22, vol: 0.12, freq: 900 });
  }
  explode() {
    this.noise({ dur: 0.35, vol: 0.28, freq: 480 });
    this.tone({ freq: 150, to: 38, dur: 0.32, type: 'triangle', vol: 0.2 });
    this.tone({ freq: 90, to: 30, dur: 0.45, type: 'sawtooth', vol: 0.12, delay: 0.04 });
  }
  ping() {
    // shot sparking off concrete — no penetration
    this.tone({ freq: 1500, to: 700, dur: 0.07, type: 'triangle', vol: 0.08 });
    this.noise({ dur: 0.05, vol: 0.06, freq: 3000, type: 'highpass' });
  }

  /* --- announcer voice --- */
  speak(text, { pitch = 0.7, rate = 0.85 } = {}) {
    if (this.muted || !('speechSynthesis' in window)) return;
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.pitch = pitch;
      u.rate = rate;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    } catch (e) { /* voice unavailable — on-screen text still carries the moment */ }
  }
  gameOverVoice() {
    this.speak('Game over', { pitch: 0.5, rate: 0.7 });
  }
  roundVoice(n) {
    this.speak(`Round ${n}. Skate!`, { pitch: 0.8, rate: 0.95 });
  }
}

const sfx = new Sfx();