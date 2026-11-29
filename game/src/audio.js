// Neon Ronin — Dojo Clash: every sound is synthesized with WebAudio.
// No audio files ship with the game: a short oscillator burst plus a noise
// burst, shaped by an envelope, is a punch, a block, a bell or a KO boom.
'use strict';

const AudioFX = {
  ctx: null,
  muted: false,
  _noise: null,
};

/** Create the context on first user gesture; browsers block it before then. */
AudioFX.ensure = function () {
  if (this.ctx) {
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();
    const len = this.ctx.sampleRate;
    this._noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this._noise.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  } catch (e) {
    this.ctx = null;
  }
};

/** One tone: frequency slides from `from` to `to` over `dur` seconds. */
AudioFX.tone = function (from, to, dur, type, gain) {
  if (!this.ctx || this.muted) return;
  const t = this.ctx.currentTime;
  const osc = this.ctx.createOscillator();
  const amp = this.ctx.createGain();
  osc.type = type || 'square';
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t + dur);
  amp.gain.setValueAtTime(gain || 0.12, t);
  amp.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(amp).connect(this.ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
};

/** Filtered noise burst, for impacts and whooshes. */
AudioFX.noise = function (dur, freq, gain) {
  if (!this.ctx || this.muted || !this._noise) return;
  const t = this.ctx.currentTime;
  const src = this.ctx.createBufferSource();
  src.buffer = this._noise;
  const filter = this.ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = freq || 1200;
  const amp = this.ctx.createGain();
  amp.gain.setValueAtTime(gain || 0.15, t);
  amp.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filter).connect(amp).connect(this.ctx.destination);
  src.start(t);
  src.stop(t + dur + 0.02);
};

AudioFX.play = function (name) {
  if (!this.ctx || this.muted) return;
  switch (name) {
    case 'punch': this.tone(180, 70, 0.09, 'square', 0.16); this.noise(0.07, 900, 0.12); break;
    case 'kick': this.tone(120, 45, 0.14, 'square', 0.2); this.noise(0.1, 700, 0.16); break;
    case 'block': this.tone(900, 700, 0.06, 'triangle', 0.12); break;
    case 'jump': this.tone(300, 620, 0.12, 'sine', 0.07); break;
    case 'special': this.tone(200, 900, 0.22, 'sawtooth', 0.12); this.noise(0.2, 2400, 0.1); break;
    case 'hit': this.noise(0.08, 1500, 0.14); break;
    case 'ko': this.tone(90, 28, 0.6, 'sawtooth', 0.28); this.noise(0.5, 500, 0.25); break;
    case 'bell': this.tone(1240, 1240, 0.5, 'sine', 0.14); this.tone(1860, 1860, 0.4, 'sine', 0.07); break;
    case 'round': this.tone(660, 660, 0.18, 'triangle', 0.12); break;
    default: break;
  }
};

AudioFX.toggleMute = function () {
  this.muted = !this.muted;
  return this.muted;
};
