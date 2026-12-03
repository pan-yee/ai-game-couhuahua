// =========================================================================
// 主入口：响应式画布适配、触控/鼠标（点击、双击选组、滑动多选、上拉出牌）与 60fps 主循环
// =========================================================================
window.LSHP = window.LSHP || {};

(function (LSHP) {
  'use strict';

  const { G, ASSETS } = LSHP;
  const W = G.W;
  const H = G.H;

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  let DPR = Math.min(window.devicePixelRatio || 1, 2.5);

  function resizeCanvas() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const scale = Math.min(vw / W, vh / H);
    const cssW = Math.floor(W * scale);
    const cssH = Math.floor(H * scale);
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;

    const nextDpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.round(W * nextDpr);
    canvas.height = Math.round(H * nextDpr);
    if (Math.abs(nextDpr - DPR) > 0.08 && ASSETS.loaded) {
      DPR = nextDpr;
      LSHP.rebuildBakedAssets(W, H, DPR);
    } else {
      DPR = nextDpr;
    }
  }

  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  function toLogical(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H
    };
  }

  let lastClickUid = null;
  let lastClickTime = 0;
  let dragStart = null;
  let dragVisitedUids = new Set();

  function findCardHit(px, py) {
    for (let i = G.handHitboxes.length - 1; i >= 0; i--) {
      const hb = G.handHitboxes[i];
      if (px >= hb.x && px <= hb.x + hb.w && py >= hb.y && py <= hb.y + hb.h) {
        return hb;
      }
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

  canvas.addEventListener('pointerdown', (e) => {
    const { x: px, y: py } = toLogical(e);
    LSHP.sfx.init();
    if (typeof LSHP.sfx.startBgm === 'function') LSHP.sfx.startBgm();

    // 1. 优先响应界面按钮（逆序保证弹窗按钮置顶）
    for (let i = G.buttons.length - 1; i >= 0; i--) {
      const b = G.buttons[i];
      if (!b.disabled && px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) {
        b.onClick();
        return;
      }
    }
    if (G.modal) return;

    // 2. 牌桌手牌交互：优先检测组合角标点击（一键选整组！）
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

      // 检测手牌点选 / 双击成组 / 滑动多选
      const hit = findCardHit(px, py);
      if (hit) {
        const now = performance.now();
        if (G.phase === 'TRICK_PLAY' && hit.uid === lastClickUid && now - lastClickTime < 340 && hit.combo) {
          LSHP.selectComboCards(hit.combo);
          lastClickUid = null;
          return;
        }
        lastClickUid = hit.uid;
        lastClickTime = now;

        LSHP.sfx.playClick();
        toggleCardSelection(hit.uid);
        dragStart = { x: px, y: py, uid: hit.uid };
        dragVisitedUids = new Set([hit.uid]);
        return;
      }
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    const { x: px, y: py } = toLogical(e);
    if (G.modal || G.screen !== 'PLAY_TABLE') {
      G.hoverCardUid = null;
      return;
    }

    const hit = findCardHit(px, py);
    G.hoverCardUid = hit ? hit.uid : null;

    // 滑动连选或上滑快捷掀牌
    if (dragStart && (e.buttons === 1 || e.pointerType === 'touch')) {
      const dy = py - dragStart.y;
      // 向上猛划超过 62px 且已有合法选牌 -> 快捷掀牌出击！
      if (G.phase === 'TRICK_PLAY' && G.turnSeat === 0 && dy < -64 && G.selectedUids.size > 0) {
        dragStart = null;
        LSHP.handlePlayerXianPai();
        return;
      }
      // 横向划过其他手牌 -> 顺滑连续勾选
      if (hit && !dragVisitedUids.has(hit.uid) && Math.abs(dy) < 42) {
        dragVisitedUids.add(hit.uid);
        LSHP.sfx.playClick();
        toggleCardSelection(hit.uid);
      }
    }
  });

  window.addEventListener('pointerup', () => {
    dragStart = null;
    dragVisitedUids.clear();
  });

  // 键盘快捷操作支持（电脑端极其爽快）
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && G.modal) {
      LSHP.setInspectedCard(null);
      G.modal = null;
      return;
    }
    if (G.modal) return;
    if (G.screen === 'PLAY_TABLE' && G.phase === 'TRICK_PLAY' && G.turnSeat === 0) {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        LSHP.handlePlayerXianPai();
      } else if (e.key.toLowerCase() === 'h') {
        LSHP.handlePlayerHint();
      } else if (e.key.toLowerCase() === 'k') {
        LSHP.handlePlayerAnKou();
      }
    }
  });

  // 启动素材加载与 60fps 主循环
  LSHP.loadAllAssets(W, H, DPR);

  let lastTs = performance.now();
  function loop(now) {
    const dt = Math.min(50, Math.max(8, now - lastTs));
    lastTs = now;

    LSHP.updateEngine(dt);

    ctx.save();
    ctx.scale(DPR, DPR);
    LSHP.renderFrame(ctx, now);
    ctx.restore();

    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})(window.LSHP);
