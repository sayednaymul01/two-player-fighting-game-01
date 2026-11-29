// audio.js — every sound is synthesized with WebAudio. No audio files ship.
// A tiny helper builds short bursts: a filtered noise hit, a sine thump,
// or a square blip. The audio context is created lazily on the first
// user gesture, because browsers block sound before one.

(function () {
  'use strict';

  var ctx = null;
  var master = null;
  var muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);
    return true;
  }

  function unlock() {
    ensure();
  }

  window.addEventListener('keydown', unlock, { once: false });
  window.addEventListener('mousedown', unlock, { once: false });

  function toggleMute() {
    muted = !muted;
    if (master) master.gain.value = muted ? 0 : 0.35;
    return muted;
  }

  function isMuted() {
    return muted;
  }

  // A short noise burst through a low-pass filter: punches, blocks, steps.
  function noiseBurst(dur, freq, gain, when) {
    if (!ctx || muted) return;
    var t = ctx.currentTime + (when || 0);
    var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    var buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    var src = ctx.createBufferSource();
    src.buffer = buffer;
    var filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    var g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t);
  }

  // A sine thump that slides down in pitch: kicks, slams, the KO boom.
  function thump(startFreq, endFreq, dur, gain, when) {
    if (!ctx || muted) return;
    var t = ctx.currentTime + (when || 0);
    var osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
    var g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  // A short square blip: bells, UI clicks, the round-start chime.
  function blip(freq, dur, gain, when, type) {
    if (!ctx || muted) return;
    var t = ctx.currentTime + (when || 0);
    var osc = ctx.createOscillator();
    osc.type = type || 'square';
    osc.frequency.value = freq;
    var g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  // A rising whoosh for specials: filtered noise swept upward.
  function whoosh(dur, gain) {
    if (!ctx || muted) return;
    var t = ctx.currentTime;
    var len = Math.floor(ctx.sampleRate * dur);
    var buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (0.4 + 0.6 * (i / len));
    }
    var src = ctx.createBufferSource();
    src.buffer = buffer;
    var filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(300, t);
    filter.frequency.exponentialRampToValueAtTime(3200, t + dur);
    filter.Q.value = 1.2;
    var g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t);
  }

  var Sounds = {
    punch: function () { noiseBurst(0.07, 900, 0.7); thump(180, 70, 0.09, 0.5); },
    kick: function () { noiseBurst(0.1, 600, 0.8); thump(140, 50, 0.14, 0.7); },
    block: function () { noiseBurst(0.05, 3200, 0.45); blip(1900, 0.05, 0.18, 0, 'triangle'); },
    jump: function () { blip(300, 0.09, 0.12, 0, 'sine'); },
    special: function () { whoosh(0.28, 0.6); },
    hit: function () { noiseBurst(0.06, 1200, 0.6); },
    bell: function () {
      blip(1180, 0.5, 0.35, 0, 'triangle');
      blip(1180, 0.5, 0.3, 0.35, 'triangle');
    },
    ko: function () {
      thump(220, 28, 0.7, 0.9);
      noiseBurst(0.5, 500, 0.7);
      blip(90, 0.6, 0.3, 0.05, 'sawtooth');
    },
    click: function () { blip(700, 0.05, 0.2, 0, 'triangle'); },
    round: function () { blip(880, 0.12, 0.3, 0, 'triangle'); blip(1320, 0.18, 0.3, 0.12, 'triangle'); }
  };

  window.Sounds = Sounds;
  window.AudioToggle = { toggleMute: toggleMute, isMuted: isMuted, unlock: unlock };
})();
