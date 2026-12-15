// ---------------------------------------------------------------------------
// Procedural audio: WebAudio ambience, generative music, SFX
// ---------------------------------------------------------------------------
const AudioSys = {
  ctx: null, started: false, muted: false,
  windGain: null, fallGain: null, caveGain: null, cryptGain: null, templeGain: null,
  glideGain: null, fallLevel: 0, caveLevel: 0, cryptLevel: 0, templeLevel: 0,
  nextPluck: 0, nextPad: 0, padIdx: 0, nextChirp: 0,
  _caveTarget: 0, _cryptTarget: 0, _templeTarget: 0, _fallTarget: 0,

  makeNoiseBuffer(sec) {
    const ctx = this.ctx, len = Math.floor(ctx.sampleRate * sec);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  },
  makeImpulse(sec, decay) {
    const ctx = this.ctx, len = Math.floor(ctx.sampleRate * sec);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const n = Math.random() * 2 - 1;
        last = last * 0.62 + n * 0.38;
        d[i] = last * Math.pow(1 - t, decay) * (1 - Math.exp(-i / 200));
      }
    }
    return buf;
  },

  start() {
    if (this.started) { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { this.ctx = new AC(); } catch (e) { return; }
    const ctx = this.ctx;
    this.started = true;
    this.master = ctx.createGain(); this.master.gain.value = 0.85; this.master.connect(ctx.destination);
    // gentle master compression
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 18; comp.ratio.value = 3.5; comp.attack.value = 0.01; comp.release.value = 0.25;
    this.master.disconnect(); this.master.connect(comp); comp.connect(ctx.destination);
    // reverb bus
    this.convolver = ctx.createConvolver(); this.convolver.buffer = this.makeImpulse(2.8, 2.6);
    this.reverbGain = ctx.createGain(); this.reverbGain.gain.value = 0.55;
    this.convolver.connect(this.reverbGain); this.reverbGain.connect(this.master);
    this.send = ctx.createGain(); this.send.gain.value = 1; this.send.connect(this.convolver);
    // delay bus for plucks
    this.delay = ctx.createDelay(1.0); this.delay.delayTime.value = 0.36;
    const fb = ctx.createGain(); fb.gain.value = 0.32;
    const dWet = ctx.createGain(); dWet.gain.value = 0.35;
    this.delay.connect(fb); fb.connect(this.delay); this.delay.connect(dWet); dWet.connect(this.master);
    this.delaySend = ctx.createGain(); this.delaySend.gain.value = 1; this.delaySend.connect(this.delay);

    this.noiseBuf = this.makeNoiseBuffer(3.0);
    const noiseLoop = (filters) => {
      const src = ctx.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
      let node = src;
      for (const f of filters) { f && (node = node.connect(f)); }
      src.start();
      return node;
    };
    // wind
    this.windGain = ctx.createGain(); this.windGain.gain.value = 0.0;
    this.windFilter = ctx.createBiquadFilter(); this.windFilter.type = 'lowpass'; this.windFilter.frequency.value = 420; this.windFilter.Q.value = 0.4;
    const windSrc = noiseLoop([this.windFilter, this.windGain]);
    this.windGain.connect(this.master);
    let lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
    let lg = ctx.createGain(); lg.gain.value = 0.035; lfo.connect(lg); lg.connect(this.windGain.gain); lfo.start();
    lfo = ctx.createOscillator(); lfo.frequency.value = 0.11;
    lg = ctx.createGain(); lg.gain.value = 150; lfo.connect(lg); lg.connect(this.windFilter.frequency); lfo.start();
    this.windGain.gain.setTargetAtTime(0.11, ctx.currentTime, 1.5);

    // waterfall
    this.fallGain = ctx.createGain(); this.fallGain.gain.value = 0;
    const fFilt = ctx.createBiquadFilter(); fFilt.type = 'bandpass'; fFilt.frequency.value = 850; fFilt.Q.value = 0.55;
    noiseLoop([fFilt, this.fallGain]); this.fallGain.connect(this.master);

    // glider whoosh
    this.glideGain = ctx.createGain(); this.glideGain.gain.value = 0;
    const gFilt = ctx.createBiquadFilter(); gFilt.type = 'bandpass'; gFilt.frequency.value = 520; gFilt.Q.value = 0.8;
    noiseLoop([gFilt, this.glideGain]); this.glideGain.connect(this.master);

    // cave drone
    this.caveGain = ctx.createGain(); this.caveGain.gain.value = 0;
    const cFilt = ctx.createBiquadFilter(); cFilt.type = 'lowpass'; cFilt.frequency.value = 240;
    for (const f of [55, 82.5, 110.3]) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const g = ctx.createGain(); g.gain.value = 0.22; o.connect(g); g.connect(cFilt); o.start();
    }
    cFilt.connect(this.caveGain); this.caveGain.connect(this.master); this.caveGain.connect(this.send);

    // crypt drone
    this.cryptGain = ctx.createGain(); this.cryptGain.gain.value = 0;
    const kFilt = ctx.createBiquadFilter(); kFilt.type = 'lowpass'; kFilt.frequency.value = 190;
    for (const f of [48.9, 73.2, 98.4]) {
      const o = ctx.createOscillator(); o.type = f > 60 ? 'triangle' : 'sawtooth'; o.frequency.value = f;
      const g = ctx.createGain(); g.gain.value = f > 60 ? 0.08 : 0.16;
      o.connect(g); g.connect(kFilt); o.start();
      if (f > 60) { const v = ctx.createOscillator(); v.frequency.value = 0.31; const vg = ctx.createGain(); vg.gain.value = 0.7; v.connect(vg); vg.connect(o.frequency); v.start(); }
    }
    kFilt.connect(this.cryptGain); this.cryptGain.connect(this.master); this.cryptGain.connect(this.send);

    // temple shimmer pad
    this.templeGain = ctx.createGain(); this.templeGain.gain.value = 0;
    for (const f of [293.66, 440, 587.33]) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const g = ctx.createGain(); g.gain.value = 0.045;
      o.connect(g); g.connect(this.templeGain); o.start();
    }
    this.templeGain.connect(this.master); this.templeGain.connect(this.send);

    this.nextPluck = ctx.currentTime + 1.2;
    this.nextPad = ctx.currentTime + 0.4;
    this.nextChirp = ctx.currentTime + 2.5;
  },

  // ---- building blocks ----
  _env(g, t, a, peak, d, sustainEnd) {
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, sustainEnd), t + a + d);
  },
  tone(freq, t, dur, gain, type, opts) {
    if (!this.ctx) return;
    opts = opts || {};
    const ctx = this.ctx;
    const o = ctx.createOscillator(); o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (opts.toFreq) o.frequency.exponentialRampToValueAtTime(Math.max(20, opts.toFreq), t + (opts.sweep || dur));
    if (opts.detune) o.detune.value = opts.detune;
    const g = ctx.createGain();
    const a = opts.attack === undefined ? 0.008 : opts.attack;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dur);
    let node = g;
    if (opts.lowpass) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = opts.lowpass; g.connect(f); node = f; }
    o.connect(g);
    node.connect(opts.dest || this.master);
    if (opts.send) { const s = ctx.createGain(); s.gain.value = opts.send; node.connect(s); s.connect(this.send); }
    o.start(t); o.stop(t + a + dur + 0.05);
    return o;
  },
  noiseBurst(t, dur, gain, filterType, freq, q, dest, sweepTo) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuf;
    src.playbackRate.value = 0.8 + Math.random() * 0.4;
    const f = ctx.createBiquadFilter(); f.type = filterType || 'bandpass'; f.frequency.setValueAtTime(freq, t); f.Q.value = q || 0.8;
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(dest || this.master);
    src.start(t, Math.random() * 2); src.stop(t + dur + 0.05);
  },

  // ---- SFX ----
  jump() {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    this.tone(210, t, 0.16, 0.11, 'sine', { toFreq: 440, sweep: 0.14 });
    this.noiseBurst(t, 0.14, 0.045, 'highpass', 900, 0.6);
  },
  doubleJump() {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    this.tone(380, t, 0.2, 0.10, 'sine', { toFreq: 860, sweep: 0.16 });
    this.tone(1320, t + 0.03, 0.22, 0.035, 'triangle', { send: 0.6 });
    this.tone(1760, t + 0.08, 0.25, 0.03, 'triangle', { send: 0.6 });
    this.noiseBurst(t, 0.2, 0.05, 'bandpass', 1400, 0.9, null, 2400);
  },
  land(strength) {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    const s = clamp(strength === undefined ? 1 : Number(strength) || 1, 0.2, 1.4);
    this.tone(120, t, 0.12, 0.10 * s, 'sine', { toFreq: 55, sweep: 0.1 });
    this.noiseBurst(t, 0.1, 0.05 * s, 'lowpass', 420, 0.5);
  },
  step(surface) {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    const p = 0.85 + Math.random() * 0.3;
    if (surface === 'stone' || surface === 'wood') {
      this.noiseBurst(t, 0.05, 0.035, 'bandpass', (surface === 'wood' ? 420 : 700) * p, 1.2);
      this.tone(surface === 'wood' ? 150 : 190, t, 0.045, 0.03, 'sine', { toFreq: 90 });
    } else {
      this.noiseBurst(t, 0.07, 0.04, 'bandpass', 520 * p, 0.7);
      this.tone(88 * p, t, 0.05, 0.035, 'sine', { toFreq: 60 });
    }
  },
  splash() {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    this.noiseBurst(t, 0.3, 0.10, 'bandpass', 1100, 0.7, null, 500);
    this.tone(420, t, 0.12, 0.04, 'sine', { toFreq: 200 });
  },
  collect(n) {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    const base = [0, 2, 4, 7, 9, 12, 16, 19][n || 0] || 0;
    const scale = [293.66, 329.63, 369.99, 440, 493.88, 587.33, 659.25, 739.99, 880];
    const idxs = [0, 2, 4, 5, 7, 8];
    for (let i = 0; i < 6; i++) {
      const f = scale[Math.min(scale.length - 1, idxs[i] + base * 0.25 | 0)] * (i > 4 ? 2 : 1);
      this.tone(f, t + i * 0.085, 0.9, 0.075, 'sine', { send: 0.9, attack: 0.01 });
      this.tone(f * 2, t + i * 0.085, 0.45, 0.022, 'triangle', { send: 0.6 });
    }
    this.noiseBurst(t, 0.6, 0.045, 'highpass', 4200, 0.5);
  },
  bridgeForm() {
    if (!this.ctx) return; const ctx = this.ctx, t = ctx.currentTime;
    // deep rumble
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(90, t); f.frequency.exponentialRampToValueAtTime(260, t + 3.5); f.Q.value = 0.5;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5, t + 1.2); g.gain.setValueAtTime(0.4, t + 3.6); g.gain.exponentialRampToValueAtTime(0.0001, t + 6.5);
    src.connect(f); f.connect(g); g.connect(this.master); g.connect(this.send);
    src.start(t); src.stop(t + 7);
    // rising shimmer arpeggio
    const notes = [293.66, 369.99, 440, 587.33, 739.99, 880, 1174.66, 1479.98, 1760, 2349.32];
    for (let i = 0; i < notes.length; i++) {
      this.tone(notes[i], t + 0.6 + i * 0.38, 1.6, 0.055, 'sine', { send: 1.0, attack: 0.02 });
      this.tone(notes[i] * 0.5, t + 0.6 + i * 0.38, 1.8, 0.04, 'triangle', { send: 0.7, attack: 0.05 });
    }
    this.tone(73.42, t + 0.5, 5.0, 0.12, 'sine', { attack: 1.2, send: 0.6 });
    this.tone(110, t + 0.5, 5.0, 0.07, 'sine', { attack: 1.5, send: 0.6 });
  },
  respawn() {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    this.tone(330, t, 0.3, 0.05, 'sine', { toFreq: 660, sweep: 0.25, send: 0.7 });
    this.tone(495, t + 0.1, 0.5, 0.035, 'sine', { send: 0.8 });
    this.noiseBurst(t, 0.35, 0.03, 'bandpass', 900, 0.8, null, 2600);
  },
  sheep() {
    if (!this.ctx) return; const ctx = this.ctx, t = ctx.currentTime;
    const base = 200 + Math.random() * 60;
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(base, t); o.frequency.linearRampToValueAtTime(base * 0.82, t + 0.38);
    const v = ctx.createOscillator(); v.frequency.value = 11; const vg = ctx.createGain(); vg.gain.value = 7; v.connect(vg); vg.connect(o.frequency);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 780; bp.Q.value = 2.2;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.055, t + 0.04); g.gain.setValueAtTime(0.045, t + 0.24); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
    o.connect(bp); bp.connect(g); g.connect(this.master); g.connect(this.send);
    o.start(t); o.stop(t + 0.5); v.start(t); v.stop(t + 0.5);
  },
  chirp() {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    const base = 2100 + Math.random() * 1400;
    const n = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      const tt = t + i * (0.07 + Math.random() * 0.04);
      this.tone(base * (0.9 + Math.random() * 0.3), tt, 0.07, 0.022, 'sine', { toFreq: base * (1.2 + Math.random() * 0.5), sweep: 0.05, send: 0.6 });
    }
  },
  ghost() {
    if (!this.ctx) return; const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(420 + Math.random() * 160, t); o.frequency.linearRampToValueAtTime(260 + Math.random() * 80, t + 1.6);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.028, t + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
    o.connect(g); g.connect(this.send); g.connect(this.master);
    o.start(t); o.stop(t + 2.0);
  },
  ending() {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    const chord = [146.83, 220, 293.66, 369.99, 440, 659.25];
    for (let i = 0; i < chord.length; i++) {
      this.tone(chord[i], t + i * 0.06, 6.5, 0.075, i % 2 ? 'sine' : 'triangle', { attack: 1.2, send: 1.0 });
      this.tone(chord[i] * 2, t + 0.5 + i * 0.14, 2.6, 0.03, 'sine', { attack: 0.02, send: 1.0 });
    }
    const arp = [587.33, 739.99, 880, 1174.66, 1479.98, 1760];
    for (let i = 0; i < arp.length; i++) this.tone(arp[i], t + 1.4 + i * 0.22, 2.2, 0.04, 'sine', { send: 1.1 });
  },
  toggleMute() {
    if (!this.ctx) return;
    this.muted = !this.muted;
    this.master.gain.setTargetAtTime(this.muted ? 0 : 0.85, this.ctx.currentTime, 0.08);
    return this.muted;
  },

  // ---- generative music ----
  _schedule() {
    const ctx = this.ctx, now = ctx.currentTime;
    if (now + 0.35 > this.nextPluck) {
      // pentatonic D major pluck
      const scale = [293.66, 329.63, 369.99, 440, 493.88, 587.33, 659.25, 739.99, 880];
      const mode = this._cryptTarget > 0.5 ? 1 : 0;
      if (Math.random() < 0.72) {
        let f = scale[Math.floor(Math.random() * scale.length)];
        if (mode) f = f * (Math.random() < 0.5 ? 0.944 : 0.891); // darker tint in crypt area
        const t = this.nextPluck;
        this.tone(f, t, 1.9, 0.055, 'triangle', { attack: 0.006, send: 0.55, dest: this.master });
        this.tone(f * 2, t, 0.8, 0.018, 'sine', { attack: 0.004, send: 0.4 });
        // feed delay
        this.tone(f, t, 0.25, 0.03, 'sine', { dest: this.delaySend });
      }
      this.nextPluck = now + 1.05 + Math.random() * 0.9;
    }
    if (now + 0.6 > this.nextPad) {
      const pads = [[146.83, 220, 293.66, 369.99], [123.47, 185, 246.94, 293.66], [110, 164.81, 220, 329.63], [164.81, 246.94, 329.63, 440]];
      const ch = pads[this.padIdx % pads.length]; this.padIdx++;
      const t = this.nextPad;
      for (let i = 0; i < ch.length; i++) {
        this.tone(ch[i], t, 6.8, 0.032, 'sine', { attack: 2.2, send: 0.8 });
        this.tone(ch[i] * 1.003, t, 6.8, 0.02, 'triangle', { attack: 2.6, send: 0.8 });
      }
      this.nextPad = now + 7.2;
    }
    if (now + 0.2 > this.nextChirp) {
      if (this._cryptTarget < 0.4) this.chirp();
      this.nextChirp = now + 2.5 + Math.random() * 5;
    }
  },

  update(dt, state) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    this._fallTarget = state.fall || 0;
    this._caveTarget = state.cave || 0;
    this._cryptTarget = state.crypt || 0;
    this._templeTarget = state.temple || 0;
    this.fallGain.gain.setTargetAtTime(this._fallTarget * 0.16, t, 0.2);
    this.caveGain.gain.setTargetAtTime(this._caveTarget * 0.55, t, 0.4);
    this.cryptGain.gain.setTargetAtTime(this._cryptTarget * 0.4, t, 0.4);
    this.templeGain.gain.setTargetAtTime(this._templeTarget * 0.6, t, 0.5);
    this.glideGain.gain.setTargetAtTime(state.gliding ? 0.22 : 0, t, state.gliding ? 0.08 : 0.15);
    this._schedule();
  }
};

// Never let an audio glitch interrupt gameplay
['jump', 'doubleJump', 'land', 'step', 'splash', 'collect', 'bridgeForm', 'respawn', 'sheep', 'chirp', 'ghost', 'ending', 'update'].forEach((k) => {
  const fn = AudioSys[k];
  AudioSys[k] = function () { try { return fn.apply(AudioSys, arguments); } catch (e) { if (!AudioSys._err) { AudioSys._err = true; console.warn('Audio warning:', e && e.message ? e.message : e); } } };
});
