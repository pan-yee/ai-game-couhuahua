// =========================================================================
// 跨端运行时桥接层 (Browser / WeChat wx / Douyin tt / Xiaohongshu xhs / TapTap)
// =========================================================================
(function (root) {
  'use strict';

  root.LSHP = root.LSHP || {};
  const LSHP = root.LSHP;

  const env = {
    platformApi: null,
    assetPrefix: '',

    configure(opts) {
      if (opts.platformApi !== undefined) this.platformApi = opts.platformApi;
      if (opts.assetPrefix !== undefined) this.assetPrefix = opts.assetPrefix;
    },

    createCanvas() {
      if (this.platformApi && typeof this.platformApi.createCanvas === 'function') {
        return this.platformApi.createCanvas();
      }
      if (typeof document !== 'undefined' && document.createElement) {
        return document.createElement('canvas');
      }
      throw new Error('No canvas factory available in current runtime');
    },

    createImage() {
      if (this.platformApi && typeof this.platformApi.createImage === 'function') {
        return this.platformApi.createImage();
      }
      if (typeof Image !== 'undefined') {
        return new Image();
      }
      throw new Error('No image factory available in current runtime');
    },

    createAudioContext() {
      try {
        if (this.platformApi && typeof this.platformApi.createWebAudioContext === 'function') {
          return this.platformApi.createWebAudioContext();
        }
        const AC = root.AudioContext || root.webkitAudioContext;
        if (AC) return new AC();
      } catch (_) {}
      return null;
    },

    now() {
      if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
        return performance.now();
      }
      return Date.now();
    },

    resolveAsset(relPath) {
      return this.assetPrefix ? (this.assetPrefix + relPath) : relPath;
    },

    getStorage(key) {
      if (LSHP.platformManager) {
        return LSHP.platformManager.getStorage(key);
      }
      try {
        if (typeof localStorage !== 'undefined') {
          const raw = localStorage.getItem(key);
          return raw === null ? null : JSON.parse(raw);
        }
      } catch (_) {}
      return null;
    },

    setStorage(key, val) {
      if (LSHP.platformManager) {
        return LSHP.platformManager.setStorage(key, val);
      }
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(key, JSON.stringify(val));
          return true;
        }
      } catch (_) {}
      return false;
    },

    vibrate(heavy = false) {
      if (LSHP.platformManager) {
        LSHP.platformManager.vibrateShort(heavy ? 'heavy' : 'light');
      }
    },

    reportEvent(name, data) {
      if (LSHP.platformManager) {
        LSHP.platformManager.reportEvent(name, data);
      }
    }
  };

  LSHP.env = env;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = env;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof GameGlobal !== 'undefined' ? GameGlobal : window));
