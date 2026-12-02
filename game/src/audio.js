// LAST LIGHT HARBOUR - audio.js
// Procedural WebAudio sound: no audio files, every effect is a small
// oscillator phrase written here. Shooting, explosions, pickups, the boss
// alarm and the wave-clear jingle. M mutes; the context starts on the
// first player input, as browsers require.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }
  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t); osc.stop(t + dur);
  }
  shoot()  { this.tone(880, 0.07, 'square', 0.05, 320); }
  lance()  { this.tone(220, 0.12, 'sawtooth', 0.07, 60); }
  boom()   { this.tone(160, 0.28, 'sawtooth', 0.12, 30); this.tone(90, 0.34, 'triangle', 0.12, 24); }
  bigBoom(){ this.tone(110, 0.6, 'sawtooth', 0.16, 20); this.tone(55, 0.8, 'triangle', 0.16, 16); }
  hurt()   { this.tone(300, 0.25, 'square', 0.12, 70); }
  pickup() { this.tone(660, 0.08, 'square', 0.08); setTimeout(() => this.tone(990, 0.1, 'square', 0.08), 60); }
  graze()  { this.tone(1320, 0.05, 'sine', 0.05, 1760); }
  alarm()  { this.tone(440, 0.16, 'square', 0.1, 440); setTimeout(() => this.tone(440, 0.16, 'square', 0.1), 200); }
  clear()  { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.14, 'square', 0.08), i * 90)); }
  over()   { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => this.tone(f, 0.22, 'triangle', 0.1), i * 160)); }
}
