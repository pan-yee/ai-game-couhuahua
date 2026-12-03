'use strict';

/**
 * TapTap 小游戏 / Web 平台适配器 (TapTapAdapter)
 * 兼容 TapTap 浏览器/小游戏容器与本地安全存档降级。
 */
function createTapTapAdapter(tapApi) {
  const api = tapApi || (typeof tap !== 'undefined' ? tap : null);
  return {
    getPlatformName() { return 'taptap'; },
    getAdUnitId() { return ''; },
    hasSidebarReward() { return false; },
    hasOpenDataContext() { return false; },
    hasGameRecorder() { return false; },
    hasTapCompliance() { return Boolean(api && typeof api.checkCompliance === 'function'); },
    login() {
      if (api && typeof api.login === 'function') {
        return new Promise((resolve) => {
          api.login({ success: resolve, fail: () => resolve({ code: '', anonymous: true }) });
        });
      }
      return Promise.resolve({ code: 'taptap-guest', anonymous: true });
    },
    getStorage(key) {
      if (api && typeof api.getStorageSync === 'function') {
        try {
          const v = api.getStorageSync(key);
          return v === '' || v === undefined ? null : v;
        } catch (_) {}
      }
      try {
        if (typeof localStorage !== 'undefined') {
          const raw = localStorage.getItem(key);
          return raw === null ? null : JSON.parse(raw);
        }
      } catch (_) {}
      return null;
    },
    setStorage(key, value) {
      if (api && typeof api.setStorageSync === 'function') {
        try { api.setStorageSync(key, value); return true; } catch (_) {}
      }
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(key, JSON.stringify(value));
          return true;
        }
      } catch (_) {}
      return false;
    },
    removeStorage(key) {
      if (api && typeof api.removeStorageSync === 'function') {
        try { api.removeStorageSync(key); return true; } catch (_) {}
      }
      try {
        if (typeof localStorage !== 'undefined') localStorage.removeItem(key);
      } catch (_) {}
      return true;
    },
    vibrateShort(type = 'light') {
      if (api && typeof api.vibrateShort === 'function') {
        try { api.vibrateShort({ type }); return; } catch (_) {}
      }
      try {
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(type === 'heavy' ? 30 : 12);
        }
      } catch (_) {}
    },
    vibrateLong() {
      if (api && typeof api.vibrateLong === 'function') {
        try { api.vibrateLong(); return; } catch (_) {}
      }
    },
    showRewardedAd() { return Promise.resolve({ rewarded: false, reason: 'unavailable' }); },
    share(options = {}) {
      if (api && typeof api.shareAppMessage === 'function') {
        api.shareAppMessage(options);
        return Promise.resolve({ shared: true });
      }
      return Promise.resolve({ shared: false });
    },
    reportEvent(eventName, data) {
      if (api && typeof api.reportEvent === 'function') {
        try { api.reportEvent(eventName, data || {}); } catch (_) {}
      }
    },
    checkSidebarRewardStatus() { return Promise.resolve({ supported: false, fromSidebar: false }); },
    navigateToSidebar() { return Promise.resolve({ navigated: false }); }
  };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { createTapTapAdapter };
}
