'use strict';

/**
 * 抖音小游戏平台适配器 (DouyinAdapter)
 * 封装 tt.* 能力：存储、震动、激励视频、侧边栏复访、录屏分享与事件上报。
 */
const DOUYIN_AD_UNITS = {
  rewarded: (typeof process !== 'undefined' && process.env && process.env.TT_REWARDED_AD_UNIT_ID) || ''
};

function createDouyinAdapter(ttApi) {
  const api = ttApi || (typeof tt !== 'undefined' ? tt : null);
  return {
    getPlatformName() { return 'douyin'; },
    getAdUnitId(slot) { return DOUYIN_AD_UNITS[slot] || ''; },
    hasSidebarReward() { return Boolean(api && typeof api.checkScene === 'function'); },
    hasOpenDataContext() { return false; },
    hasGameRecorder() { return Boolean(api && typeof api.getGameRecorderManager === 'function'); },
    hasTapCompliance() { return false; },
    login() {
      if (!api || typeof api.login !== 'function') return Promise.resolve({ code: '', anonymous: true });
      return new Promise((resolve, reject) => {
        api.login({ force: false, success: resolve, fail: reject });
      });
    },
    getStorage(key) {
      if (!api || typeof api.getStorageSync !== 'function') return null;
      try {
        const val = api.getStorageSync(key);
        return val === '' || val === undefined ? null : val;
      } catch (_) { return null; }
    },
    setStorage(key, value) {
      if (!api || typeof api.setStorageSync !== 'function') return false;
      try { api.setStorageSync(key, value); return true; } catch (_) { return false; }
    },
    removeStorage(key) {
      if (!api || typeof api.removeStorageSync !== 'function') return false;
      try { api.removeStorageSync(key); return true; } catch (_) { return false; }
    },
    vibrateShort(type = 'light') {
      if (api && typeof api.vibrateShort === 'function') {
        try { api.vibrateShort({ type }); } catch (_) {}
      }
    },
    vibrateLong() {
      if (api && typeof api.vibrateLong === 'function') {
        try { api.vibrateLong(); } catch (_) {}
      }
    },
    showRewardedAd(adUnitId) {
      const id = adUnitId || DOUYIN_AD_UNITS.rewarded;
      if (!api || typeof api.createRewardedVideoAd !== 'function' || !id) {
        return Promise.resolve({ rewarded: false, reason: 'unavailable' });
      }
      const ad = api.createRewardedVideoAd({ adUnitId: id });
      return new Promise((resolve) => {
        const onClose = (res) => {
          if (ad.offClose) ad.offClose(onClose);
          resolve({ rewarded: Boolean(res && res.isEnded) });
        };
        ad.onClose(onClose);
        ad.show().catch(() => {
          ad.load().then(() => ad.show()).catch(() => {
            if (ad.offClose) ad.offClose(onClose);
            resolve({ rewarded: false, reason: 'load_failed' });
          });
        });
      });
    },
    share(options = {}) {
      if (api && typeof api.shareAppMessage === 'function') {
        api.shareAppMessage({
          title: options.title || '梁山花牌局 · 陕西48张传统花花牌，绝杀抠底爽翻天！',
          imageUrl: options.imageUrl || 'assets/extracted/lobby_bg.jpg',
          query: options.query || ''
        });
        return Promise.resolve({ shared: true });
      }
      return Promise.resolve({ shared: false });
    },
    reportEvent(eventName, data) {
      if (api && typeof api.reportAnalytics === 'function') {
        try { api.reportAnalytics(eventName, data || {}); } catch (_) {}
      }
    },
    checkSidebarRewardStatus() {
      if (!api || typeof api.checkScene !== 'function') {
        return Promise.resolve({ supported: false, fromSidebar: false });
      }
      return new Promise((resolve) => {
        api.checkScene({
          scene: 'sidebar',
          success: (res) => resolve({ supported: Boolean(res && res.isExist), fromSidebar: false }),
          fail: () => resolve({ supported: false, fromSidebar: false })
        });
      });
    },
    navigateToSidebar() {
      if (!api || typeof api.navigateToScene !== 'function') {
        return Promise.resolve({ navigated: false });
      }
      return new Promise((resolve) => {
        api.navigateToScene({
          scene: 'sidebar',
          success: () => resolve({ navigated: true }),
          fail: () => resolve({ navigated: false })
        });
      });
    }
  };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { createDouyinAdapter };
}
