'use strict';

/**
 * 微信 / 抖音 / 小红书统一小游戏运行时 (minigame/runtime.js)
 * 与 Web 端 100% 共用 core/*.js 核心 48 张真牌玩法与高精 Canvas 渲染器
 */

function createRuntime(platform, frames) {
  const root = typeof globalThis !== 'undefined' ? globalThis : (typeof GameGlobal !== 'undefined' ? GameGlobal : {});
  root.LSHP = root.LSHP || {};

  const { platformManager } = require('./platform/PlatformManager');
  const flags = safeRequire('./platform/platform-flags', { __PLATFORM__: 'wechat' });
  const target = flags.__PLATFORM__ || 'wechat';

  // 自动挂载对应平台适配器
  if (target === 'douyin') {
    const { createDouyinAdapter } = require('./platform/DouyinAdapter');
    platformManager.setAdapter(createDouyinAdapter(platform));
  } else if (target === 'xiaohongshu') {
    const { createXiaohongshuAdapter } = require('./platform/XiaohongshuAdapter');
    platformManager.setAdapter(createXiaohongshuAdapter(platform));
  } else if (target === 'taptap') {
    const { createTapTapAdapter } = require('./platform/TapTapAdapter');
    platformManager.setAdapter(createTapTapAdapter(platform));
  } else {
    const { createWechatAdapter } = require('./platform/WechatAdapter');
    platformManager.setAdapter(createWechatAdapter(platform));
  }

  // 加载环境桥接与共享核心引擎
  const env = require('./core/env');
  env.configure({ platformApi: platform, assetPrefix: '' });

  require('./core/cards');
  require('./core/rules');
  require('./core/audio');
  require('./core/assets');
  require('./core/engine');
  require('./core/renderer');

  const analytics = require('./analytics').createAnalytics(platform, target);
  analytics.send('launch', { platform: target });

  const LSHP = root.LSHP;
  const { G, ASSETS } = LSHP;
  const W = G.W;
  const H = G.H;

  // 重新从原生小游戏存储同步玩家存档
  if (typeof LSHP.reloadStats === 'function') {
    LSHP.reloadStats();
  }

  // 创建主屏 Canvas 并适配竖屏分辨率
  const canvas = platform.createCanvas();
  const ctx = canvas.getContext('2d');

  let view = { cssW: 450, cssH: 800, dpr: 2, scale: 1, offX: 0, offY: 0 };

  function syncViewport() {
    let info = { windowWidth: 390, windowHeight: 844, pixelRatio: 2 };
    try {
      info = typeof platform.getWindowInfo === 'function'
        ? platform.getWindowInfo()
        : (typeof platform.getSystemInfoSync === 'function' ? platform.getSystemInfoSync() : info);
    } catch (_) {}

    const vw = (info && (info.windowWidth || info.screenWidth)) || 390;
    const vh = (info && (info.windowHeight || info.screenHeight)) || 844;
    const dpr = Math.min((info && info.pixelRatio) || 2, 2.5);
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);

    const scale = Math.min(vw / W, vh / H);
    const offX = (vw - W * scale) / 2;
    const offY = (vh - H * scale) / 2;
    view = { cssW: vw, cssH: vh, dpr, scale, offX, offY };

    if (ASSETS.loaded) {
      LSHP.rebuildBakedAssets(W, H, Math.min(dpr * scale, 2.5));
    }
  }

  syncViewport();
  LSHP.loadAllAssets(W, H, Math.min(view.dpr * view.scale, 2.5));

  // 注册微信/抖音/小红书主动分享菜单
  try {
    if (typeof platform.showShareMenu === 'function') {
      platform.showShareMenu({ withShareTicket: true, menus: ['shareAppMessage', 'shareTimeline'] });
    }
    if (typeof platform.onShareAppMessage === 'function') {
      platform.onShareAppMessage(() => ({
        title: `梁山花牌局 · 陕西48张传统花花牌（已获忠义星章 ${LSHP.stats.stars} 枚）`,
        imageUrl: 'assets/extracted/lobby_bg.jpg'
      }));
    }
  } catch (_) {}

  // 坐标映射：屏幕触摸坐标 -> 逻辑坐标 (450 × 800)
  function toLogical(touch) {
    const tx = touch.clientX !== undefined ? touch.clientX : touch.x;
    const ty = touch.clientY !== undefined ? touch.clientY : touch.y;
    return {
      x: (tx - view.offX) / view.scale,
      y: (ty - view.offY) / view.scale
    };
  }

  function findCardHit(px, py) {
    for (let i = G.handHitboxes.length - 1; i >= 0; i--) {
      const hb = G.handHitboxes[i];
      if (px >= hb.x && px <= hb.x + hb.w && py >= hb.y && py <= hb.y + hb.h) return hb;
    }
    return null;
  }

  function toggleCardSelection(uid) {
    if (G.selectedUids.has(uid)) {
      G.selectedUids.delete(uid);
    } else {
      const maxSel = G.phase === 'BURY' ? 3 : 4;
      if (G.selectedUids.size >= maxSel) {
        const first = G.selectedUids.values().next().value;
        G.selectedUids.delete(first);
      }
      G.selectedUids.add(uid);
    }
  }

  let lastTapUid = null;
  let lastTapTime = 0;
  let dragStart = null;
  let dragVisited = new Set();

  function handleTouchStart(ev) {
    const touch = (ev.changedTouches && ev.changedTouches[0]) || (ev.touches && ev.touches[0]);
    if (!touch) return;
    const { x: px, y: py } = toLogical(touch);
    LSHP.sfx.init();
    if (typeof LSHP.sfx.startBgm === 'function') LSHP.sfx.startBgm();

    for (let i = G.buttons.length - 1; i >= 0; i--) {
      const b = G.buttons[i];
      if (!b.disabled && px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) {
        b.onClick();
        return;
      }
    }
    if (G.modal) return;

    if (G.screen === 'PLAY_TABLE' && (G.phase === 'BURY' || G.phase === 'TRICK_PLAY')) {
      if (G.phase === 'TRICK_PLAY') {
        for (let i = G.badgeHitboxes.length - 1; i >= 0; i--) {
          const bh = G.badgeHitboxes[i];
          if (px >= bh.x && px <= bh.x + bh.w && py >= bh.y && py <= bh.y + bh.h) {
            LSHP.selectComboCards(bh.cards);
            return;
          }
        }
      }
      const hit = findCardHit(px, py);
      if (hit) {
        const now = env.now();
        if (G.phase === 'TRICK_PLAY' && hit.uid === lastTapUid && now - lastTapTime < 340 && hit.combo) {
          LSHP.selectComboCards(hit.combo);
          lastTapUid = null;
          return;
        }
        lastTapUid = hit.uid;
        lastTapTime = now;
        LSHP.sfx.playClick();
        toggleCardSelection(hit.uid);
        dragStart = { x: px, y: py, uid: hit.uid };
        dragVisited = new Set([hit.uid]);
      }
    }
  }

  function handleTouchMove(ev) {
    if (!dragStart || G.modal || G.screen !== 'PLAY_TABLE') return;
    const touch = (ev.touches && ev.touches[0]) || (ev.changedTouches && ev.changedTouches[0]);
    if (!touch) return;
    const { x: px, y: py } = toLogical(touch);
    const dy = py - dragStart.y;
    if (G.phase === 'TRICK_PLAY' && G.turnSeat === 0 && dy < -64 && G.selectedUids.size > 0) {
      dragStart = null;
      LSHP.handlePlayerXianPai();
      return;
    }
    const hit = findCardHit(px, py);
    if (hit && !dragVisited.has(hit.uid) && Math.abs(dy) < 42) {
      dragVisited.add(hit.uid);
      LSHP.sfx.playClick();
      toggleCardSelection(hit.uid);
    }
  }

  function handleTouchEnd() {
    dragStart = null;
    dragVisited.clear();
  }

  if (typeof platform.onTouchStart === 'function') platform.onTouchStart(handleTouchStart);
  if (typeof platform.onTouchMove === 'function') platform.onTouchMove(handleTouchMove);
  if (typeof platform.onTouchEnd === 'function') platform.onTouchEnd(handleTouchEnd);
  if (typeof platform.onWindowResize === 'function') platform.onWindowResize(syncViewport);

  let running = true;
  let rafId = null;
  let lastTs = env.now();

  const reqFrame = frames && frames.request
    ? frames.request
    : (cb => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(cb) : setTimeout(() => cb(env.now()), 16)));
  const cancelFrame = frames && frames.cancel
    ? frames.cancel
    : (id => { if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(id); else clearTimeout(id); });

  let gameStartReported = false;
  function loop(ts) {
    if (!running) return;
    const now = typeof ts === 'number' ? ts : env.now();
    const dt = Math.min(50, Math.max(8, now - lastTs));
    lastTs = now;

    LSHP.updateEngine(dt);

    ctx.save();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#140a05';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.translate(view.offX * view.dpr, view.offY * view.dpr);
    ctx.scale(view.scale * view.dpr, view.scale * view.dpr);
    LSHP.renderFrame(ctx, now);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.restore();

    if (!gameStartReported) {
      gameStartReported = true;
      try {
        if (platform && typeof platform.reportGameStart === 'function') {
          platform.reportGameStart();
        }
      } catch (_) {}
    }

    rafId = reqFrame(loop);
  }

  if (typeof platform.onHide === 'function') {
    platform.onHide(() => {
      running = false;
      if (rafId) cancelFrame(rafId);
      if (LSHP.sfx && typeof LSHP.sfx.pauseAll === 'function') LSHP.sfx.pauseAll();
    });
  }
  if (typeof platform.onShow === 'function') {
    platform.onShow(() => {
      if (LSHP.sfx && typeof LSHP.sfx.resumeAll === 'function') LSHP.sfx.resumeAll();
      if (!running) {
        running = true;
        lastTs = env.now();
        rafId = reqFrame(loop);
      }
    });
  }

  rafId = reqFrame(loop);

  return {
    target,
    canvas,
    stop() {
      running = false;
      if (rafId) cancelFrame(rafId);
    },
    LSHP
  };
}

function safeRequire(id, fallback) {
  try { return require(id); } catch (_) { return fallback; }
}

module.exports = { createRuntime };
