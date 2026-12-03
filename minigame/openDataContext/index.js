'use strict';
// 微信小游戏开放数据域占位入口（用于后续拓展好友忠义星章榜）
if (typeof wx !== 'undefined' && typeof wx.onMessage === 'function') {
  wx.onMessage(() => {});
}
