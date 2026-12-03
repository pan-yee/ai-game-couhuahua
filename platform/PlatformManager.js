'use strict';

/**
 * 统一平台抽象层 (PlatformManager) — 参照《喵塔叠叠乐》多平台架构
 * 统一封装微信 / 抖音 / 小红书 / TapTap / Web 浏览器的存储、震动、激励视频、分享、侧边栏与上报能力。
 */

function createNoopAdapter(name) {
  const mem = Object.create(null);
  return {
    getPlatformName() { return name || 'web'; },
    hasSidebarReward() { return false; },
    hasOpenDataContext() { return false; },
    hasGameRecorder() { return false; },
    hasTapCompliance() { return false; },
    login() { return Promise.resolve({ code: 'guest', anonymous: true }); },
    getStorage(key) {
      try {
        if (typeof localStorage !== 'undefined') {
          const raw = localStorage.getItem(key);
          return raw === null ? null : JSON.parse(raw);
        }
      } catch (_) {}
      return Object.prototype.hasOwnProperty.call(mem, key) ? mem[key] : null;
    },
    setStorage(key, value) {
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(key, JSON.stringify(value));
          return true;
        }
      } catch (_) {}
      mem[key] = value;
      return true;
    },
    removeStorage(key) {
      try {
        if (typeof localStorage !== 'undefined') localStorage.removeItem(key);
      } catch (_) {}
      delete mem[key];
      return true;
    },
    vibrateShort(type) {
      try {
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(type === 'heavy' ? 30 : 12);
        }
      } catch (_) {}
    },
    vibrateLong() {
      try {
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(60);
        }
      } catch (_) {}
    },
    showRewardedAd() { return Promise.resolve({ rewarded: false, reason: 'unavailable' }); },
    share() { return Promise.resolve({ shared: false }); },
    reportEvent() {},
    getAdUnitId() { return ''; },
    checkSidebarRewardStatus() { return Promise.resolve({ supported: false, fromSidebar: false }); },
    navigateToSidebar() { return Promise.resolve({ navigated: false }); }
  };
}

class PlatformManager {
  constructor() {
    this._adapter = createNoopAdapter('web');
  }
  setAdapter(adapter) {
    if (!adapter || typeof adapter.getPlatformName !== 'function') {
      throw new Error('Invalid platform adapter');
    }
    this._adapter = adapter;
    return this._adapter;
  }
  getAdapter() { return this._adapter; }
  getPlatformName() { return this._adapter.getPlatformName(); }
  hasSidebarReward() { return Boolean(this._adapter.hasSidebarReward && this._adapter.hasSidebarReward()); }
  hasOpenDataContext() { return Boolean(this._adapter.hasOpenDataContext && this._adapter.hasOpenDataContext()); }
  hasGameRecorder() { return Boolean(this._adapter.hasGameRecorder && this._adapter.hasGameRecorder()); }
  hasTapCompliance() { return Boolean(this._adapter.hasTapCompliance && this._adapter.hasTapCompliance()); }
  login(opts) { return this._adapter.login(opts); }
  getStorage(key) { return this._adapter.getStorage(key); }
  setStorage(key, value) { return this._adapter.setStorage(key, value); }
  removeStorage(key) { return this._adapter.removeStorage(key); }
  vibrateShort(type) { if (this._adapter.vibrateShort) this._adapter.vibrateShort(type); }
  vibrateLong() { if (this._adapter.vibrateLong) this._adapter.vibrateLong(); }
  showRewardedAd(adUnitId) { return this._adapter.showRewardedAd(adUnitId); }
  share(options) { return this._adapter.share(options); }
  reportEvent(eventName, data) { if (this._adapter.reportEvent) this._adapter.reportEvent(eventName, data); }
  getAdUnitId(slot) { return this._adapter.getAdUnitId ? this._adapter.getAdUnitId(slot) : ''; }
  checkSidebarRewardStatus() {
    return this._adapter.checkSidebarRewardStatus
      ? this._adapter.checkSidebarRewardStatus()
      : Promise.resolve({ supported: false, fromSidebar: false });
  }
  navigateToSidebar() {
    return this._adapter.navigateToSidebar
      ? this._adapter.navigateToSidebar()
      : Promise.resolve({ navigated: false });
  }
}

const platformManager = new PlatformManager();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { PlatformManager, platformManager, createNoopAdapter };
}
if (typeof globalThis !== 'undefined') {
  globalThis.LSHP = globalThis.LSHP || {};
  globalThis.LSHP.platformManager = platformManager;
}
