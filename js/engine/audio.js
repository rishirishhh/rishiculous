/**
 * Tiny WebAudio synth for retro sound effects. No audio files.
 * Audio starts only after a user gesture (browser autoplay rules).
 */
const STORE_KEY = 'rishiculous:muted';

export class Sfx {
  constructor() {
    this.ctx = null;
    this.master = null;
    try { this.muted = localStorage.getItem(STORE_KEY) === '1'; } catch { this.muted = false; }
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.6;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  setMuted(muted) {
    this.muted = muted;
    try { localStorage.setItem(STORE_KEY, muted ? '1' : '0'); } catch { /* private mode */ }
  }

  tone(freq, dur, { type = 'square', vol = 0.05, slide = 0, delay = 0 } = {}) {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  play(name) {
    switch (name) {
      case 'jump': this.tone(380, 0.12, { vol: 0.035, slide: 260 }); break;
      case 'coin': this.tone(988, 0.05, { vol: 0.035 }); this.tone(1319, 0.09, { vol: 0.035, delay: 0.05 }); break;
      case 'money': this.tone(784, 0.05, { vol: 0.035, type: 'triangle' }); this.tone(1175, 0.1, { vol: 0.035, type: 'triangle', delay: 0.05 }); break;
      case 'stomp': this.tone(240, 0.1, { vol: 0.05, slide: -140 }); break;
      case 'hurt': this.tone(220, 0.35, { type: 'sawtooth', vol: 0.045, slide: -170 }); break;
      case 'bump': this.tone(150, 0.07, { vol: 0.05 }); break;
      case 'skill': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.08, { vol: 0.035, delay: i * 0.06 })); break;
      case 'checkpoint': [392, 523, 659].forEach((f, i) => this.tone(f, 0.1, { vol: 0.035, type: 'triangle', delay: i * 0.08 })); break;
      case 'boost': this.tone(260, 0.25, { type: 'sawtooth', vol: 0.025, slide: 520 }); break;
      case 'open': this.tone(660, 0.05, { type: 'triangle', vol: 0.04 }); this.tone(880, 0.05, { type: 'triangle', vol: 0.04, delay: 0.05 }); break;
      case 'crash': this.tone(110, 0.4, { type: 'sawtooth', vol: 0.04, slide: -60 }); break;
      case 'trophy': [659, 784, 988, 1319].forEach((f, i) => this.tone(f, 0.1, { vol: 0.035, type: 'triangle', delay: i * 0.07 })); break;
      case 'win': [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.14, { vol: 0.04, type: 'triangle', delay: i * 0.1 })); break;
      default: break;
    }
  }
}
