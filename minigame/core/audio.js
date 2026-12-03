// =========================================================================
// Web Audio API 纯代码国风音效引擎（骨牌落案、翻牌拂风、战鼓虎啸、古筝五声、胜局锣鼓）
// =========================================================================
const _rootAudio = typeof globalThis !== 'undefined' ? globalThis : (typeof GameGlobal !== 'undefined' ? GameGlobal : window);
_rootAudio.LSHP = _rootAudio.LSHP || {};

(function (LSHP) {
  'use strict';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    init() {
      if (!this.ctx) {
        if (LSHP.env && typeof LSHP.env.createAudioContext === 'function') {
          this.ctx = LSHP.env.createAudioContext();
        } else {
          const AC = _rootAudio.AudioContext || _rootAudio.webkitAudioContext;
          if (AC) this.ctx = new AC();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended' && typeof this.ctx.resume === 'function') {
        try { this.ctx.resume(); } catch (_) {}
      }
    }

    playClick() {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(580, t);
      osc.frequency.exponentialRampToValueAtTime(240, t + 0.05);
      g.gain.setValueAtTime(0.13, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.06);
    }

    playCardFlick() {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const len = Math.floor(this.ctx.sampleRate * 0.045);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.25));
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'highpass';
      flt.frequency.value = 1200;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
      src.connect(flt);
      flt.connect(g);
      g.connect(this.ctx.destination);
      src.start(t);
    }

    playCardSlap(heavy = false) {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;

      // 骨牌脆击紫檀木案声
      const bufLen = Math.floor(this.ctx.sampleRate * 0.09);
      const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufLen; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.2));
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = heavy ? 740 : 1120;
      filter.Q.value = 1.4;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(heavy ? 0.36 : 0.21, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      noise.connect(filter);
      filter.connect(ng);
      ng.connect(this.ctx.destination);
      noise.start(t);

      // 木桌共鸣低鼓
      const drum = this.ctx.createOscillator();
      const dg = this.ctx.createGain();
      drum.type = 'sine';
      drum.frequency.setValueAtTime(heavy ? 155 : 195, t);
      drum.frequency.exponentialRampToValueAtTime(46, t + 0.14);
      dg.gain.setValueAtTime(heavy ? 0.34 : 0.16, t);
      dg.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      drum.connect(dg);
      dg.connect(this.ctx.destination);
      drum.start(t);
      drum.stop(t + 0.16);
    }

    playFlip() {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(280, t);
      osc.frequency.exponentialRampToValueAtTime(620, t + 0.09);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.11);
    }

    playTrickCollect() {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      [392.0, 523.25].forEach((freq, i) => {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(freq, t + i * 0.06);
        g.gain.setValueAtTime(0.12, t + i * 0.06);
        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.06 + 0.24);
        o.connect(g);
        g.connect(this.ctx.destination);
        o.start(t + i * 0.06);
        o.stop(t + i * 0.06 + 0.25);
      });
    }

    playTigerCombo() {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;

      // 战鼓闷雷重击
      const bass = this.ctx.createOscillator();
      const bg = this.ctx.createGain();
      bass.type = 'sine';
      bass.frequency.setValueAtTime(140, t);
      bass.frequency.exponentialRampToValueAtTime(36, t + 0.34);
      bg.gain.setValueAtTime(0.42, t);
      bg.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      bass.connect(bg);
      bg.connect(this.ctx.destination);
      bass.start(t);
      bass.stop(t + 0.38);

      // 虎啸锯齿滤波扫频
      const roar = this.ctx.createOscillator();
      const rg = this.ctx.createGain();
      roar.type = 'sawtooth';
      roar.frequency.setValueAtTime(185, t + 0.03);
      roar.frequency.exponentialRampToValueAtTime(76, t + 0.52);
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(780, t + 0.03);
      flt.frequency.exponentialRampToValueAtTime(160, t + 0.54);
      flt.Q.value = 3.2;
      rg.gain.setValueAtTime(0.24, t + 0.03);
      rg.gain.exponentialRampToValueAtTime(0.001, t + 0.56);
      roar.connect(flt);
      flt.connect(rg);
      rg.connect(this.ctx.destination);
      roar.start(t + 0.03);
      roar.stop(t + 0.58);

      // 古筝五声音阶扫弦 (D E G A D5)
      [293.66, 329.63, 392.0, 440.0, 587.33, 659.25].forEach((freq, idx) => {
        const p = this.ctx.createOscillator();
        const pg = this.ctx.createGain();
        p.type = 'triangle';
        p.frequency.setValueAtTime(freq, t + idx * 0.042);
        pg.gain.setValueAtTime(0.14, t + idx * 0.042);
        pg.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.042 + 0.42);
        p.connect(pg);
        pg.connect(this.ctx.destination);
        p.start(t + idx * 0.042);
        p.stop(t + idx * 0.042 + 0.45);
      });
    }

    playWinFanfare(victory = true) {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const notes = victory
        ? [261.63, 329.63, 392.0, 523.25, 659.25, 783.99]
        : [329.63, 293.66, 261.63, 220.0];
      notes.forEach((f, i) => {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(f, t + i * 0.085);
        g.gain.setValueAtTime(0.17, t + i * 0.085);
        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.085 + 0.58);
        o.connect(g);
        g.connect(this.ctx.destination);
        o.start(t + i * 0.085);
        o.stop(t + i * 0.085 + 0.6);
      });
    }
  }

  LSHP.sfx = new SoundEngine();
})(_rootAudio.LSHP);
