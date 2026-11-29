// Ember Clash — synthesized sound effects. No audio files: every sound is
// built from oscillators and filtered noise, so the game ships nothing but
// code. The context is created lazily on the first user gesture; if the
// browser refuses audio, the game plays on silently.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = true;
  }

  ensure() {
    if (this.ctx || !this.enabled) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.35;
      this.master.connect(this.ctx.destination);
    } catch {
      this.enabled = false;
    }
  }

  resume() {
    this.ensure();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  tone({ freq = 440, to = null, dur = 0.1, type = 'sine', gain = 0.5, when = 0 }) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (to !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g); g.connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  noise({ dur = 0.1, gain = 0.4, freq = 1000, q = 1, when = 0 }) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter); filter.connect(g); g.connect(this.master);
    src.start(t0);
  }

  punch() { this.noise({ dur: 0.09, gain: 0.6, freq: 900 }); this.tone({ freq: 160, to: 50, dur: 0.12, type: 'sine', gain: 0.7 }); }
  heavy() { this.noise({ dur: 0.16, gain: 0.8, freq: 500 }); this.tone({ freq: 110, to: 35, dur: 0.22, type: 'sine', gain: 0.9 }); }
  block() { this.tone({ freq: 1250, to: 900, dur: 0.06, type: 'square', gain: 0.18 }); this.noise({ dur: 0.05, gain: 0.25, freq: 3200 }); }
  whiff() { this.noise({ dur: 0.08, gain: 0.15, freq: 1800, q: 2 }); }
  jump() { this.noise({ dur: 0.12, gain: 0.12, freq: 700, q: 3 }); }
  ko() {
    this.tone({ freq: 90, to: 28, dur: 0.7, type: 'sine', gain: 1.0 });
    this.noise({ dur: 0.5, gain: 0.7, freq: 220 });
    this.tone({ freq: 520, to: 780, dur: 0.25, type: 'triangle', gain: 0.25, when: 0.05 });
  }
  bell() { this.tone({ freq: 1240, dur: 0.5, type: 'sine', gain: 0.3 }); this.tone({ freq: 1860, dur: 0.4, type: 'sine', gain: 0.15, when: 0.02 }); }
  special() { this.tone({ freq: 220, to: 1400, dur: 0.25, type: 'sawtooth', gain: 0.25 }); this.noise({ dur: 0.2, gain: 0.3, freq: 2400 }); }
  select() { this.tone({ freq: 660, dur: 0.07, type: 'triangle', gain: 0.3 }); this.tone({ freq: 990, dur: 0.09, type: 'triangle', gain: 0.3, when: 0.07 }); }
}
