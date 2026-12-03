'use strict';

const VERSION = '1.3.1';

function createAnalytics(platform, target = 'wechat') {
  return {
    version: VERSION,
    send(eventName, payload = {}) {
      const data = Object.assign({ version: VERSION, platform: target }, payload || {});
      try {
        if (platform && typeof platform.reportEvent === 'function') {
          platform.reportEvent(eventName, data);
        } else if (platform && typeof platform.reportAnalytics === 'function') {
          platform.reportAnalytics(eventName, data);
        }
      } catch (_) {}
    }
  };
}

module.exports = { VERSION, createAnalytics };
