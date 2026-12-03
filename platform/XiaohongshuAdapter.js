'use strict';

/**
 * 小红书小游戏平台适配器 (XiaohongshuAdapter)
 */
const XHS_AD_UNITS = {
  rewarded: (typeof process !== 'undefined' && process.env && process.env.XHS_REWARDED_AD_UNIT_ID) || ''
};

function createXiaohongshuAdapter(xhsApi) {
  const api = xhsApi || (typeof xhs !== 'undefined' ? xhs : (typeof wx !== 'undefined' ? wx : null));
  return {
    getPlatformName() { return 'xiaohongshu'; },
    getAdUnitId(slot) { return XHS_AD_UNITS[slot] || ''; },
    hasSidebarReward() { return false; },
    hasOpenDataContext() { return false; },
    hasGameRecorder() { return false; },
    hasTapCompliance() { return false; },
    login() {
      if (!api || typeof api.login !== 'function') return Promise.resolve({ code: '', anonymous: true });
      return new Promise((resolve, reject) => {
        api.login({ success: resolve, fail: reject });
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
      const id = adUnitId || XHS_AD_UNITS.rewarded;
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
          title: options.title || '梁山花牌局 · 国风木刻陕西四十八张花花牌！',
          imageUrl: options.imageUrl || 'assets/extracted/lobby_bg.jpg'
        });
        return Promise.resolve({ shared: true });
      }
      return Promise.resolve({ shared: false });
    },
    reportEvent(eventName, data) {
      if (api && typeof api.reportEvent === 'function') {
        try { api.reportEvent(eventName, data || {}); } catch (_) {}
      } else if (api && typeof api.reportAnalytics === 'function') {
        try { api.reportAnalytics(eventName, data || {}); } catch (_) {}
      }
    },
    checkSidebarRewardStatus() { return Promise.resolve({ supported: false, fromSidebar: false }); },
    navigateToSidebar() { return Promise.resolve({ navigated: false }); }
  };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { createXiaohongshuAdapter };
}
