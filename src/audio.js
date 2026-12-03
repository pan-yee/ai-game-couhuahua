// =========================================================================
// 国风多轨音频引擎：古风茶馆古筝循环 BGM + 6段梁山好汉语音 + Web Audio 骨牌/虎啸/锣鼓 SFX
// 兼容 Web 浏览器 (HTMLAudioElement + Web Audio) 与微信/抖音/小红书小游戏 (InnerAudioContext)
// =========================================================================
const _rootAudio = typeof globalThis !== 'undefined' ? globalThis : (typeof GameGlobal !== 'undefined' ? GameGlobal : window);
_rootAudio.LSHP = _rootAudio.LSHP || {};

(function (LSHP) {
  'use strict';

  const VOICE_FILES = {
    jiaoxian: 'assets/audio/vo_jiaoxian.mp3',
    xianpai: 'assets/audio/vo_xianpai.mp3',
    baizhen: 'assets/audio/vo_baizhen.mp3',
    niuhu: 'assets/audio/vo_niuhu.mp3',
    koudi: 'assets/audio/vo_koudi.mp3',
    shoudi: 'assets/audio/vo_shoudi.mp3'
  };
  const BGM_FILE = 'assets/audio/bgm_teahouse.mp3';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.bgmMuted = false;
      this.voiceMuted = false;

      this._bgmEl = null;
      this._bgmBaseVol = 0.28;
      this._bgmStarted = false;
      this._bgmWasPlayingBeforeHide = false;

      this._voicePool = Object.create(null);
      this._mgVoiceCtx = null;
      this._activeVoice = null;
      this._lastVoiceKey = '';
      this._lastVoiceAt = 0;
      this._duckTimer = null;

      this._bindVisibility();
    }

    _resolvePath(rel) {
      if (LSHP.env && typeof LSHP.env.resolveAsset === 'function') {
        return LSHP.env.resolveAsset(rel);
      }
      return rel;
    }

    _isMiniGameAudio() {
      return !!(LSHP.env && LSHP.env.platformApi && typeof LSHP.env.platformApi.createInnerAudioContext === 'function');
    }

    _bindVisibility() {
      try {
        if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
          document.addEventListener('visibilitychange', () => {
            if (document.hidden) this.pauseAll();
            else this.resumeAll();
          });
        }
      } catch (_) {}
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

    startBgm() {
      if (this.muted || this.bgmMuted) return;
      try {
        if (!this._bgmEl) {
          const src = this._resolvePath(BGM_FILE);
          if (this._isMiniGameAudio()) {
            const inner = LSHP.env.platformApi.createInnerAudioContext();
            inner.src = src;
            inner.loop = true;
            inner.volume = this._bgmBaseVol;
            if (typeof inner.onError === 'function') inner.onError(() => {});
            this._bgmEl = inner;
          } else if (typeof Audio !== 'undefined') {
            const el = new Audio(src);
            el.loop = true;
            el.preload = 'auto';
            el.volume = this._bgmBaseVol;
            this._bgmEl = el;
          }
        }
        if (!this._bgmEl) return;

        if (this._isMiniGameAudio()) {
          if (!this._bgmStarted || this._bgmEl.paused) {
            this._bgmEl.volume = this._bgmBaseVol;
            this._bgmEl.play();
            this._bgmStarted = true;
          }
        } else if (this._bgmEl.paused) {
          this._bgmEl.volume = this._bgmBaseVol;
          const p = this._bgmEl.play();
          if (p && typeof p.then === 'function') {
            p.then(() => { this._bgmStarted = true; }).catch(() => {});
          } else {
            this._bgmStarted = true;
          }
        }
      } catch (_) {}
    }

    stopBgm() {
      try {
        if (this._bgmEl && typeof this._bgmEl.pause === 'function') {
          this._bgmEl.pause();
        }
      } catch (_) {}
    }

    _restoreBgmSoon() {
      if (this._duckTimer) {
        clearTimeout(this._duckTimer);
        this._duckTimer = null;
      }
      if (this._bgmEl && !this.muted && !this.bgmMuted) {
        try { this._bgmEl.volume = this._bgmBaseVol; } catch (_) {}
      }
    }

    _duckBgm(ms = 4800) {
      if (!this._bgmEl) return;
      try {
        this._bgmEl.volume = 0.08;
        if (this._duckTimer) clearTimeout(this._duckTimer);
        this._duckTimer = setTimeout(() => {
          this._restoreBgmSoon();
        }, ms);
      } catch (_) {}
    }

    setMuted(flag) {
      this.muted = !!flag;
      if (this.muted) {
        this.stopBgm();
        this.stopVoice();
      } else {
        this.init();
        if (!this.bgmMuted) this.startBgm();
      }
    }

    toggleMute() {
      this.setMuted(!this.muted);
      if (!this.muted) this.playClick();
    }

    setBgmMuted(flag) {
      this.bgmMuted = !!flag;
      if (this.bgmMuted) this.stopBgm();
      else if (!this.muted) this.startBgm();
    }

    setVoiceMuted(flag) {
      this.voiceMuted = !!flag;
      if (this.voiceMuted) this.stopVoice();
    }

    pauseAll() {
      this._bgmWasPlayingBeforeHide = !!(this._bgmEl && !this._bgmEl.paused);
      this.stopBgm();
      this.stopVoice();
    }

    resumeAll() {
      if (this._bgmWasPlayingBeforeHide && !this.muted && !this.bgmMuted) {
        this.startBgm();
      }
    }

    stopVoice() {
      try {
        if (this._activeVoice && typeof this._activeVoice.pause === 'function') {
          this._activeVoice.pause();
          if ('currentTime' in this._activeVoice) this._activeVoice.currentTime = 0;
        }
        if (this._mgVoiceCtx && typeof this._mgVoiceCtx.stop === 'function') {
          this._mgVoiceCtx.stop();
        }
      } catch (_) {}
      this._activeVoice = null;
    }

    playVoice(key) {
      if (this.muted || this.voiceMuted) return;
      const rel = VOICE_FILES[key];
      if (!rel) return;

      const now = Date.now();
      if (this._lastVoiceKey === key && now - this._lastVoiceAt < 900) return;
      this._lastVoiceKey = key;
      this._lastVoiceAt = now;

      try {
        const src = this._resolvePath(rel);
        this.stopVoice();
        this._duckBgm(5000);

        if (this._isMiniGameAudio()) {
          if (!this._mgVoiceCtx) {
            this._mgVoiceCtx = LSHP.env.platformApi.createInnerAudioContext();
            if (typeof this._mgVoiceCtx.onError === 'function') this._mgVoiceCtx.onError(() => this._restoreBgmSoon());
            if (typeof this._mgVoiceCtx.onEnded === 'function') this._mgVoiceCtx.onEnded(() => this._restoreBgmSoon());
          }
          this._mgVoiceCtx.src = src;
          this._mgVoiceCtx.volume = 0.96;
          this._mgVoiceCtx.play();
        } else if (typeof Audio !== 'undefined') {
          let el = this._voicePool[key];
          if (!el) {
            el = new Audio(src);
            el.preload = 'auto';
            el.addEventListener('ended', () => this._restoreBgmSoon());
            this._voicePool[key] = el;
          }
          el.currentTime = 0;
          el.volume = 0.96;
          this._activeVoice = el;
          const p = el.play();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        }
      } catch (_) {}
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

  LSHP.VOICE_FILES = VOICE_FILES;
  LSHP.BGM_FILE = BGM_FILE;
  LSHP.sfx = new SoundEngine();
})(_rootAudio.LSHP);
