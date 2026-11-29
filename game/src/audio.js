// audio.js — all sound is synthesized with WebAudio. No audio files,
// no network. Everything is guarded so a missing AudioContext never
// breaks the game (headless screenshots run silent).

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicOn = true;
    this.musicTimer = 0;
    this.musicStep = 0;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    } catch (e) { this.ctx = null; }
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'square';
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
      gain.gain.setValueAtTime(vol || 0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch (e) { /* silent */ }
  }

  noise(dur, vol, lowpass) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol || 0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      let node = src;
      if (lowpass) {
        const f = this.ctx.createBiquadFilter();
        f.type = 'lowpass'; f.frequency.value = lowpass;
        src.connect(f); node = f;
      }
      node.connect(gain).connect(this.ctx.destination);
      src.start(t);
    } catch (e) { /* silent */ }
  }

  jab() { this.noise(0.07, 0.16, 3200); this.tone(190, 0.06, 'square', 0.08, 120); }
  heavy() { this.noise(0.12, 0.26, 1800); this.tone(120, 0.12, 'sawtooth', 0.12, 55); }
  sweep() { this.noise(0.1, 0.2, 2400); this.tone(160, 0.09, 'triangle', 0.1, 70); }
  special() {
    this.tone(90, 0.35, 'sawtooth', 0.16, 420);
    this.noise(0.3, 0.22, 1200);
  }
  block() { this.tone(520, 0.05, 'square', 0.07, 380); }
  jump() { this.tone(240, 0.1, 'sine', 0.07, 480); }
  land() { this.noise(0.06, 0.1, 900); }
  ko() {
    this.noise(0.5, 0.4, 700);
    this.tone(70, 0.5, 'sawtooth', 0.2, 30);
    this.tone(140, 0.3, 'square', 0.1, 60);
  }
  bell() { this.tone(880, 0.5, 'sine', 0.14); this.tone(1320, 0.4, 'sine', 0.07); }
  ui() { this.tone(660, 0.06, 'sine', 0.08, 880); }

  // A slow dusk-drone: two detuned sines and a sparse plucked line.
  musicTick(dt) {
    if (!this.ctx || this.muted || !this.musicOn) return;
    this.musicTimer -= dt;
    if (this.musicTimer > 0) return;
    this.musicTimer = 0.42;
    const scale = [220, 261.6, 293.7, 329.6, 392, 440];
    this.musicStep++;
    if (this.musicStep % 8 === 0) this.tone(110, 1.6, 'sine', 0.045);
    if (this.musicStep % 2 === 0) {
      const n = scale[(this.musicStep * 7 + 3) % scale.length];
      this.tone(n, 0.5, 'triangle', 0.028);
    }
  }
}
