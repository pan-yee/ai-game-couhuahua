// =========================================================================
// 高精五画面 Canvas 2D 渲染器（复用 5 张原画提取素材 + 3D 翻牌 + 金虎暴击 + 锦缎卷轴）
// =========================================================================
const _rootRenderer = typeof globalThis !== 'undefined' ? globalThis : (typeof GameGlobal !== 'undefined' ? GameGlobal : window);
_rootRenderer.LSHP = _rootRenderer.LSHP || {};

(function (LSHP) {
  'use strict';

  const { G, ASSETS, CARD_DEFS, roundRectPath } = LSHP;
  const W = G.W;
  const H = G.H;

  let inspectedCardDef = null; // 牌谱弹窗内点选放大细看

  function setInspectedCard(def) {
    inspectedCardDef = def;
  }

  // =========================================================================
  // 通用绘制组件：按钮、卡牌（支持 3D 水平翻转）、合规图标（竹筹/忠义星章）
  // =========================================================================
  function addBtn(ctx, id, x, y, w, h, label, style, onClick, disabled = false, imgKey = null) {
    G.buttons.push({ id, x, y, w, h, label, style, onClick, disabled });
    if (style === 'INVISIBLE') return;

    ctx.save();
    if (disabled) ctx.globalAlpha = 0.42;

    if (imgKey && ASSETS.raw[imgKey]) {
      ctx.shadowColor = style === 'GOLD_RED' ? 'rgba(255,180,68,0.52)' : 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = style === 'GOLD_RED' && !disabled ? 14 : 6;
      ctx.drawImage(ASSETS.raw[imgKey], x, y, w, h);
      ctx.globalAlpha = 1;
      ctx.restore();
      return;
    }

    roundRectPath(ctx, x, y, w, h, Math.min(12, h * 0.3));
    if (style === 'GOLD_RED') {
      const g = ctx.createLinearGradient(x, y, x, y + h);
      g.addColorStop(0, '#d43a26');
      g.addColorStop(0.52, '#a31e12');
      g.addColorStop(1, '#681009');
      ctx.fillStyle = g;
      ctx.shadowColor = 'rgba(244,142,48,0.48)';
      ctx.shadowBlur = 12;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#f6ca6e';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (style === 'JADE') {
      const g = ctx.createLinearGradient(x, y, x, y + h);
      g.addColorStop(0, '#2f654a');
      g.addColorStop(1, '#173828');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = '#deb567';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else {
      const g = ctx.createLinearGradient(x, y, x, y + h);
      g.addColorStop(0, '#4f321e');
      g.addColorStop(1, '#28170c');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = '#c8974b';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    ctx.fillStyle = style === 'GOLD_RED' ? '#fff5d8' : '#efe0b8';
    ctx.font = `bold ${Math.min(18, Math.round(h * 0.44))}px "STKaiti", "Kaiti SC", "KaiTi", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + h / 2 + 0.5);
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawCardSprite(ctx, cardId, x, y, w, h, faceDown = false, highlight = false, flipProgress = 1, canBeatGlow = false) {
    // flipProgress: 0 -> 1 表示完成一次 3D 翻面 (0..0.5 缩窄旧面, 0.5..1 展开新面)
    const fp = Math.max(0, Math.min(1, flipProgress));
    const scaleX = fp < 1 ? Math.abs(Math.cos(fp * Math.PI)) : 1;
    const effectiveFaceDown = fp < 0.5 ? !faceDown : faceDown;
    const img = effectiveFaceDown ? ASSETS.cardBack : ASSETS.cards[cardId];
    if (!img) return;

    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.scale(Math.max(0.04, scaleX), 1);

    ctx.shadowColor = highlight
      ? 'rgba(255,208,92,0.9)'
      : (canBeatGlow ? 'rgba(246,190,78,0.55)' : 'rgba(0,0,0,0.56)');
    ctx.shadowBlur = highlight ? 15 : (canBeatGlow ? 9 : 7);
    ctx.shadowOffsetY = highlight ? 2 : 4;

    ctx.drawImage(img, -w / 2, -h / 2, w, h);

    if (highlight) {
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#ffdb74';
      ctx.lineWidth = 2.4;
      roundRectPath(ctx, -w / 2 - 1, -h / 2 - 1, w + 2, h + 2, 5);
      ctx.stroke();
    } else if (canBeatGlow && !effectiveFaceDown) {
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,214,108,0.72)';
      ctx.lineWidth = 1.4;
      roundRectPath(ctx, -w / 2, -h / 2, w, h, 4);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBambooTallyIcon(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    for (let i = -1; i <= 1; i++) {
      ctx.save();
      ctx.translate(i * 4.5, Math.abs(i) * 1.2);
      ctx.rotate(i * 0.12);
      ctx.fillStyle = '#9bb86c';
      ctx.strokeStyle = '#384d21';
      ctx.lineWidth = 1;
      roundRectPath(ctx, -2.2, -9, 4.4, 18, 1.5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#bd3124';
      ctx.fillRect(-1.5, -3, 3, 6);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawStarBadgeIcon(ctx, x, y, r = 8) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#f2be49';
    ctx.strokeStyle = '#7e4910';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? r : r * 0.45;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // =========================================================================
  // 画面一：烛光紫檀开局大厅（直接复用图 1 高精国风主视觉 + 动态烛火与流光）
  // =========================================================================
  function renderMenu(ctx, now) {
    if (ASSETS.raw.lobbyBg) {
      ctx.drawImage(ASSETS.raw.lobbyBg, 0, 0, W, H);
    } else if (ASSETS.tableBg) {
      ctx.drawImage(ASSETS.tableBg, 0, 0, W, H);
    }

    // 1. 左侧蜡烛实时摇曳暖光叠加（精准落在原画烛芯位置 x=36, y=396）
    const cx = 37, cy = 396;
    const flick = Math.sin(now * 0.011) * 3 + Math.cos(now * 0.023) * 1.8;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const glow = ctx.createRadialGradient(cx + flick * 0.3, cy, 4, cx, cy, 138 + flick * 2.5);
    glow.addColorStop(0, 'rgba(255,228,138,0.44)');
    glow.addColorStop(0.45, 'rgba(244,142,46,0.18)');
    glow.addColorStop(1, 'rgba(244,142,46,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, 145, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.restore();

    // 2. 「开局切磋」朱砂描金按钮斜向呼吸流光（精准对齐原画坐标，柔滑无硬边）
    const sx = 64, sy = 632, sw = 322, sh = 78;
    const shimmerPhase = (now * 0.00048) % 2.2;
    if (shimmerPhase < 1) {
      ctx.save();
      roundRectPath(ctx, sx + 26, sy + 12, sw - 52, sh - 24, 24);
      ctx.clip();
      const bx = sx - 60 + shimmerPhase * (sw + 140);
      ctx.translate(bx, sy + sh / 2);
      ctx.rotate(0.32);
      const sg = ctx.createLinearGradient(-46, 0, 46, 0);
      sg.addColorStop(0, 'rgba(255,244,196,0)');
      sg.addColorStop(0.5, 'rgba(255,244,196,0.28)');
      sg.addColorStop(1, 'rgba(255,244,196,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(-48, -sh, 96, sh * 2);
      ctx.restore();
    }

    // 3. 绑定隐形精准热区到原画四大按钮 + 顶部四个古铜功能徽钮
    // 主按钮：开局切磋
    addBtn(ctx, 'start_game', sx, sy, sw, sh, '', 'INVISIBLE', LSHP.startNewMatch);
    // 左下按钮：规则
    addBtn(ctx, 'open_rules', 102, 728, 118, 42, '', 'INVISIBLE', () => {
      LSHP.sfx.playClick();
      G.modal = 'RULES';
    });
    // 右下按钮：排行 / 战绩
    addBtn(ctx, 'open_stats', 230, 728, 118, 42, '', 'INVISIBLE', () => {
      LSHP.sfx.playClick();
      G.modal = 'STATS';
    });

    // 顶部四个古铜圆钮热区 + 清晰微字说明标签（让玩家一眼看懂每个图标含义）
    const topIcons = [
      {
        id: 'menu_settings', x: 40, y: 40, lbl: '设置',
        fn: () => { LSHP.sfx.playClick(); G.modal = 'SETTINGS'; }
      },
      {
        id: 'menu_codex', x: 308, y: 40, lbl: '牌谱',
        fn: () => { LSHP.sfx.playClick(); inspectedCardDef = null; G.modal = 'CODEX'; G.codexPage = 0; }
      },
      {
        id: 'menu_vfx', x: 356, y: 40, lbl: '暴击',
        fn: () => {
          LSHP.triggerTigerVfx('掀牌吃墩', '猛虎啸林 · 威震梁山！', true);
          if (typeof LSHP.sfx.playVoice === 'function') LSHP.sfx.playVoice('xianpai');
        }
      },
      {
        id: 'menu_mute', x: 408, y: 40, lbl: LSHP.sfx.muted ? '静音' : '古乐',
        fn: () => { LSHP.sfx.toggleMute(); }
      }
    ];
    topIcons.forEach(ic => {
      addBtn(ctx, ic.id, ic.x - 22, ic.y - 22, 44, 44, '', 'INVISIBLE', ic.fn);
      // 图标下方轻量古风底签
      ctx.save();
      roundRectPath(ctx, ic.x - 16, ic.y + 18, 32, 14, 4);
      ctx.fillStyle = 'rgba(20,10,5,0.82)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(218,172,92,0.55)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.fillStyle = '#f6dfaa';
      ctx.font = 'bold 9.5px "STKaiti", "Kaiti SC", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ic.lbl, ic.x, ic.y + 25.5);
      ctx.restore();
    });

    // 底部一行细雅战绩与合规标注
    ctx.save();
    roundRectPath(ctx, 74, H - 24, W - 148, 18, 9);
    ctx.fillStyle = 'rgba(14,7,3,0.72)';
    ctx.fill();
    ctx.fillStyle = 'rgba(240,214,162,0.88)';
    ctx.font = '10.5px "STKaiti", "Kaiti SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      `48张真牌 · 忠义星章 ${LSHP.stats.stars} 枚 · 竹筹 ${LSHP.stats.tallies} 根`,
      W / 2, H - 15
    );
    ctx.restore();
  }

  // =========================================================================
  // 画面二：三人 15 张留 3 底紫檀锦缎牌桌（复用鲁智深/花荣头像 + 暗扣/掀牌原画钮）
  // =========================================================================
  function renderPlayTable(ctx, now) {
    if (ASSETS.tableBg) ctx.drawImage(ASSETS.tableBg, 0, 0, W, H);

    // 1. 顶部半透明黑金顶栏
    ctx.fillStyle = 'rgba(12,11,11,0.78)';
    ctx.fillRect(0, 0, W, 44);
    ctx.strokeStyle = 'rgba(206,158,80,0.36)';
    ctx.beginPath();
    ctx.moveTo(0, 44);
    ctx.lineTo(W, 44);
    ctx.stroke();

    addBtn(ctx, 'back_menu', 10, 7, 64, 30, '⌂ 大厅', 'BRONZE', () => {
      LSHP.sfx.playClick();
      G.matchId++;
      G.screen = 'MENU';
    });
    addBtn(ctx, 'table_codex', 80, 7, 68, 30, '📜 牌谱', 'BRONZE', () => {
      LSHP.sfx.playClick();
      inspectedCardDef = null;
      G.modal = 'CODEX';
      G.codexPage = 0;
    });
    addBtn(ctx, 'table_mute', W - 76, 7, 66, 30, LSHP.sfx.muted ? '🔇 静音' : '🔊 古乐', 'BRONZE', () => {
      LSHP.sfx.toggleMute();
    });

    ctx.fillStyle = '#f5e2ba';
    ctx.font = 'bold 12.5px "STKaiti", "Kaiti SC", serif';
    ctx.textAlign = 'center';
    ctx.fillText(`48张真牌 · 已出 ${G.wonTricksTotal}/15墩`, W / 2 + 12, 17);
    ctx.fillStyle = '#d4a65a';
    ctx.font = '11px "STKaiti", "Kaiti SC", serif';
    ctx.fillText(`够:5墩  刺:8墩  底牌:×${G.bottomMult}`, W / 2 + 12, 33);

    // 2. 左上鲁智深 & 右上花荣（复用图 2 高清人物圆像）
    const drawAiSeat = (seatIdx, cx, cy) => {
      const s = G.seats[seatIdx];
      const isTurn = G.phase === 'TRICK_PLAY' && G.turnSeat === seatIdx;
      ctx.save();

      // 轮次呼吸光环
      if (isTurn) {
        const pulse = 0.65 + 0.35 * Math.sin(now * 0.008);
        ctx.strokeStyle = `rgba(255,212,96,${pulse.toFixed(2)})`;
        ctx.lineWidth = 3;
        ctx.shadowColor = '#ffcf5c';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(cx, cy, 35, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      const av = ASSETS.raw[`avatar_${s.heroKey}`];
      if (av) {
        ctx.drawImage(av, cx - 32, cy - 32, 64, 64);
      } else {
        ctx.fillStyle = '#3c2516';
        ctx.beginPath();
        ctx.arc(cx, cy, 30, 0, Math.PI * 2);
        ctx.fill();
      }

      // 庄家朱砂金环印
      if (G.dealerSeat === seatIdx && G.phase !== 'BID' && G.phase !== 'DEAL') {
        ctx.fillStyle = '#c42419';
        ctx.strokeStyle = '#ffd974';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(cx + 24, cy - 24, 11.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fff5d8';
        ctx.font = 'bold 11.5px "STKaiti", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('庄', cx + 24, cy - 23.5);
      }

      ctx.fillStyle = '#f6e4be';
      ctx.font = 'bold 14px "STKaiti", "Kaiti SC", serif';
      ctx.textAlign = 'center';
      ctx.fillText(s.name, cx, cy + 45);

      roundRectPath(ctx, cx - 44, cy + 54, 88, 22, 6);
      ctx.fillStyle = 'rgba(18,13,10,0.82)';
      ctx.fill();
      ctx.strokeStyle = isTurn ? '#f4c362' : 'rgba(202,154,76,0.42)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#edd094';
      ctx.font = 'bold 11.5px "STKaiti", "Kaiti SC", serif';
      ctx.fillText(`${s.hand.length}张 | ${s.tricks}墩`, cx, cy + 65.5);

      // AI 对话气泡（稳妥置于人物战绩胶囊下方、出牌区上方，绝不遮挡底牌或桌面牌！）
      if (s.bubbleT > 0 && s.bubble) {
        const bw = Math.max(82, s.bubble.length * 11 + 16);
        const bx = seatIdx === 2 ? 12 : W - 12 - bw;
        const by = cy + 79;
        ctx.save();
        ctx.globalAlpha = Math.min(1, s.bubbleT / 20);
        roundRectPath(ctx, bx, by, bw, 21, 7);
        ctx.fillStyle = 'rgba(248,236,208,0.96)';
        ctx.fill();
        ctx.strokeStyle = '#924020';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = '#2a150b';
        ctx.font = 'bold 10.5px "STKaiti", "Kaiti SC", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(s.bubble, bx + bw / 2, by + 11);
        ctx.globalAlpha = 1;
        ctx.restore();
      }
      ctx.restore();
    };
    drawAiSeat(2, 56, 94);
    drawAiSeat(1, W - 56, 94);

    // 3. 中央三张底牌展示区
    if (G.phase === 'BID' || G.phase === 'REVEAL_BOTTOM') {
      ctx.fillStyle = '#f8e6be';
      ctx.font = 'bold 14.5px "STKaiti", "Kaiti SC", serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        G.phase === 'BID' ? '—— 中央三张暗底（叫掀坐庄收底埋牌）——' : '—— 庄家亮底示众 ——',
        W / 2, 182
      );

      G.bottomCards.forEach((c, idx) => {
        const cw = 56, ch = 174;
        const bx = W / 2 + (idx - 1) * 70 - cw / 2;
        const by = 196;
        const showFace = G.bottomRevealed || G.peekedIdx === idx;
        const flipVal = Math.max(0, G.bottomFlips[idx]);
        drawCardSprite(ctx, c.id, bx, by, cw, ch, !showFace, showFace, flipVal);
      });

      if (G.phase === 'BID') {
        addBtn(ctx, 'bid_peek', 26, 382, 122, 42, G.peekedIdx >= 0 ? '👁️ 已窥一底' : '👁️ 天眼窥底', 'JADE', LSHP.handlePeekBottom, G.peekedIdx >= 0);
        addBtn(ctx, 'bid_yes', 158, 382, 140, 42, '🔥 叫掀坐庄', 'GOLD_RED', () => LSHP.handleBidDecision(true));
        addBtn(ctx, 'bid_no', 308, 382, 116, 42, '不掀让庄', 'BRONZE', () => LSHP.handleBidDecision(false));
      }
    } else if (G.phase === 'BURY') {
      // 埋底阶段：顶部正中显示 3 个虚线金框底牌槽，实时预览即将埋入的牌
      ctx.fillStyle = '#f6dfaa';
      ctx.font = 'bold 11.5px "STKaiti", "Kaiti SC", serif';
      ctx.textAlign = 'center';
      ctx.fillText('庄家埋底槽（请选 3 张牌埋入）', W / 2, 60);
      const chosenBury = G.seats[0].hand.filter(c => G.selectedUids.has(c.uid));
      for (let idx = 0; idx < 3; idx++) {
        const cw = 28, ch = 86;
        const bx = W / 2 + (idx - 1) * 35 - cw / 2;
        if (chosenBury[idx]) {
          drawCardSprite(ctx, chosenBury[idx].id, bx, 68, cw, ch, false, true);
        } else {
          ctx.save();
          ctx.setLineDash([4, 3]);
          ctx.strokeStyle = 'rgba(232,184,96,0.58)';
          ctx.lineWidth = 1.3;
          roundRectPath(ctx, bx, 68, cw, ch, 4);
          ctx.stroke();
          ctx.fillStyle = 'rgba(232,184,96,0.35)';
          ctx.font = 'bold 12px "STKaiti", serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('底', bx + cw / 2, 68 + ch / 2);
          ctx.restore();
        }
      }
    } else if (G.phase !== 'DEAL') {
      // 行牌阶段：顶部正中紧凑三底牌
      ctx.fillStyle = 'rgba(240,218,176,0.82)';
      ctx.font = '11px "STKaiti", "Kaiti SC", serif';
      ctx.textAlign = 'center';
      ctx.fillText(`三张底牌 (抠底 ×${G.bottomMult})`, W / 2, 60);
      G.bottomCards.forEach((c, idx) => {
        const cw = 28, ch = 86;
        const bx = W / 2 + (idx - 1) * 33 - cw / 2;
        drawCardSprite(ctx, c.id, bx, 68, cw, ch, !G.bottomRevealed, false);
      });
    }

    // 4. 中央桌面三家出牌对决区
    if (G.phase === 'TRICK_PLAY' || G.phase === 'TRICK_RESOLVE') {
      G.tablePlays.forEach((play, sIdx) => {
        if (!play || now < (play.arrivalT || 0)) return;
        const sc = LSHP.getSeatSlotCenter(sIdx);
        const cw = 44, ch = 136;
        const step = Math.min(28, 86 / Math.max(1, play.cards.length));
        const totalW = cw + (play.cards.length - 1) * step;
        const isBest = G.currentBest && G.currentBest.seat === sIdx && !play.faceDown;
        play.cards.forEach((card, k) => {
          drawCardSprite(ctx, card.id, sc.x - totalW / 2 + k * step, sc.y - ch / 2, cw, ch, play.faceDown, isBest);
        });
        // 出牌标签胶囊
        ctx.save();
        const lw = Math.max(66, play.label.length * 12 + 16);
        roundRectPath(ctx, sc.x - lw / 2, sc.y + ch / 2 + 4, lw, 20, 10);
        ctx.fillStyle = isBest ? 'rgba(148,30,16,0.9)' : 'rgba(18,12,8,0.8)';
        ctx.fill();
        ctx.strokeStyle = isBest ? '#ffd970' : 'rgba(196,154,84,0.45)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = isBest ? '#fff2c2' : '#d8c29d';
        ctx.font = 'bold 11px "STKaiti", "Kaiti SC", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(play.label, sc.x, sc.y + ch / 2 + 14.5);
        ctx.restore();
      });
    }

    // 5. 玩家席位状态条 + 实时牌型与可掀压预览
    const pSeat = G.seats[0];
    const selCards = pSeat.hand.filter(c => G.selectedUids.has(c.uid));
    const selPat = LSHP.evaluatePattern(selCards);
    let canSelBeat = false;
    if (G.phase === 'TRICK_PLAY' && G.turnSeat === 0 && selPat) {
      if (G.actedCount === 0) canSelBeat = true;
      else canSelBeat = LSHP.canBeat(selPat, G.currentBest.pat).beats;
    }

    ctx.save();
    roundRectPath(ctx, 14, 428, W - 28, 32, 8);
    ctx.fillStyle = 'rgba(18,11,7,0.82)';
    ctx.fill();
    ctx.strokeStyle = (G.phase === 'TRICK_PLAY' && G.turnSeat === 0) ? '#f0bc58' : 'rgba(204,154,72,0.38)';
    ctx.lineWidth = (G.phase === 'TRICK_PLAY' && G.turnSeat === 0) ? 1.5 : 1;
    ctx.stroke();

    // 玩家小头像
    const pAv = ASSETS.raw[`avatar_${pSeat.heroKey}`];
    if (pAv) {
      ctx.drawImage(pAv, 18, 430, 28, 28);
    }

    ctx.fillStyle = '#f6e1b5';
    ctx.font = 'bold 12.5px "STKaiti", "Kaiti SC", serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const roleTag = G.dealerSeat === 0 && G.phase !== 'BID' && G.phase !== 'DEAL' ? '【庄】' : '【闲】';
    ctx.fillText(`${roleTag}${pSeat.name} · ${pSeat.hand.length}张 · ${pSeat.tricks}墩`, 50, 444.5);

    ctx.textAlign = 'right';
    ctx.fillStyle = canSelBeat ? '#ffe072' : (selPat ? '#e0bd7a' : '#b29b76');
    let previewStr = '';
    if (G.phase === 'BURY') {
      previewStr = `选埋底 ${selCards.length}/3 张`;
    } else if (G.phase === 'TRICK_PLAY' && G.turnSeat === 0) {
      if (selCards.length === 0) {
        previewStr = G.actedCount === 0 ? '请你领牌' : `须跟 ${G.currentBest.pat.count} 张`;
      } else if (selPat) {
        previewStr = canSelBeat ? `✓ ${selPat.shortLabel}` : `${selPat.shortLabel}(压不住)`;
      } else {
        previewStr = `已选 ${selCards.length} 张(可暗扣)`;
      }
    } else if (G.phase === 'TRICK_PLAY') {
      previewStr = `${G.seats[G.turnSeat].name} 思考中…`;
    }
    ctx.fillText(previewStr, W - 24, 444.5);
    ctx.restore();

    // 6. 双排错位紫檀插牌架 (15~18 张窄长条真牌，平滑插值 + 角标一键成组 + 可压微光)
    G.handHitboxes = [];
    G.badgeHitboxes = [];
    const hand = pSeat.hand;
    const { badges, comboGroups } = LSHP.computeHandCombos(hand);
    const playableHintUids = (G.phase === 'TRICK_PLAY' && G.turnSeat === 0 && G.actedCount > 0)
      ? LSHP.getPlayableHintUids(hand, G.currentBest)
      : new Set();

    const topCount = Math.ceil(hand.length / 2);
    const row1 = hand.slice(0, topCount);
    const row2 = hand.slice(topCount);

    // 插牌木架暗槽
    ctx.fillStyle = 'rgba(12,8,6,0.74)';
    roundRectPath(ctx, 10, 466, W - 20, 264, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(198,148,72,0.36)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const drawHandRow = (cardsRow, baseY, rowIdx) => {
      if (cardsRow.length === 0) return;
      const cw = 45, ch = 138;
      const maxSpan = W - 34;
      const gap = cardsRow.length > 1 ? Math.min(47, (maxSpan - cw) / (cardsRow.length - 1)) : 0;
      const totalW = cw + (cardsRow.length - 1) * gap;
      const startX = (W - totalW) / 2;

      cardsRow.forEach((card, i) => {
        const selected = G.selectedUids.has(card.uid);
        const hovered = G.hoverCardUid === card.uid;
        const targetX = startX + i * gap;
        const targetY = baseY - (selected ? 16 : (hovered ? 5 : 0));

        // 平滑插值手牌坐标，理牌/选中极度丝滑
        let vis = G.handVisuals[card.uid];
        if (!vis) {
          vis = { x: targetX, y: targetY + 18 };
          G.handVisuals[card.uid] = vis;
        }
        vis.x += (targetX - vis.x) * 0.28;
        vis.y += (targetY - vis.y) * 0.28;

        const cx = vis.x;
        const cy = vis.y;
        const canBeatGlow = playableHintUids.has(card.uid);

        drawCardSprite(ctx, card.id, cx, cy, cw, ch, false, selected, 1, canBeatGlow);

        // 组合角标（点击可直接全选该组合！）
        const b = badges[card.uid];
        if (b) {
          const bx = cx + 1, by = cy - 12, bw = cw - 2, bh = 14;
          ctx.save();
          roundRectPath(ctx, bx, by, bw, bh, 3.5);
          ctx.fillStyle = b.col;
          ctx.fill();
          ctx.strokeStyle = '#ffe085';
          ctx.lineWidth = 0.85;
          ctx.stroke();
          ctx.fillStyle = '#fff6dc';
          ctx.font = 'bold 9px "STKaiti", "Kaiti SC", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(b.text, bx + bw / 2, by + bh / 2 + 0.5);
          ctx.restore();

          G.badgeHitboxes.push({ x: bx - 2, y: by - 2, w: bw + 4, h: bh + 4, cards: b.cards });
        }

        G.handHitboxes.push({
          uid: card.uid,
          combo: comboGroups[card.uid] || null,
          x: cx,
          y: cy,
          w: cw,
          h: rowIdx === 0 && row2.length > 0 ? 114 : ch
        });
      });
    };

    if (G.phase !== 'DEAL') {
      drawHandRow(row1, 480, 0);
      drawHandRow(row2, 588, 1);
    }

    // 7. 底部操作主控栏（复用图 2 精致古风「暗扣」「掀牌」原画按钮！）
    if (G.phase === 'BURY') {
      addBtn(ctx, 'bury_auto', 24, 738, 148, 48, '⚡ 智能选废牌', 'JADE', LSHP.handlePlayerHint);
      addBtn(ctx, 'bury_confirm', 184, 738, 242, 48, `📥 确认埋底 (${selCards.length}/3)`, 'GOLD_RED', LSHP.confirmPlayerBury, selCards.length !== 3);
    } else if (G.phase === 'TRICK_PLAY') {
      const myTurn = G.turnSeat === 0;
      const canAnKou = myTurn && G.actedCount > 0;
      addBtn(ctx, 'btn_ankou', 14, 736, 140, 50, '暗扣', 'BRONZE', LSHP.handlePlayerAnKou, !canAnKou, 'btnAnkou');
      addBtn(ctx, 'btn_hint', 162, 740, 114, 42, '💡 锦囊', 'JADE', LSHP.handlePlayerHint, !myTurn);
      addBtn(ctx, 'btn_xianpai', 284, 735, 152, 52, '掀牌', 'GOLD_RED', LSHP.handlePlayerXianPai, !myTurn, 'btnXianpai');
    }
  }

  // =========================================================================
  // 画面五：绝杀抠底 / 稳守底牌 · 宣纸锦缎卷轴结算榜（复用图 5 卷轴 + 奖章 + 按钮）
  // =========================================================================
  function renderSettlement(ctx) {
    if (ASSETS.tableBg) ctx.drawImage(ASSETS.tableBg, 0, 0, W, H);
    ctx.fillStyle = 'rgba(6,3,1,0.72)';
    ctx.fillRect(0, 0, W, H);

    const st = G.settlement;
    if (!st) return;

    const unfurl = 1 - Math.pow(1 - G.scrollUnfurl, 3);
    const sx = 24, sw = W - 48;
    const fullH = H - 86;
    const curH = Math.max(110, fullH * unfurl);
    const sy = 43 + (fullH - curH) * 0.5;

    ctx.save();
    // 卷轴本体裁剪区
    ctx.save();
    ctx.beginPath();
    ctx.rect(sx, sy + 18, sw, Math.max(0, curH - 36));
    ctx.clip();

    // 宣纸内芯底色
    const g = ctx.createLinearGradient(sx, sy, sx, sy + fullH);
    g.addColorStop(0, '#f4e4c1');
    g.addColorStop(0.5, '#ead5a8');
    g.addColorStop(1, '#dcc089');
    ctx.fillStyle = g;
    ctx.fillRect(sx, sy, sw, fullH);

    // 左右锦缎织金花边（直接复用图 5 锦缎边条）
    const borderW = 24;
    if (ASSETS.raw.scrollBrocadeL && ASSETS.raw.scrollBrocadeR) {
      ctx.drawImage(ASSETS.raw.scrollBrocadeL, sx, sy + 14, borderW, fullH - 28);
      ctx.drawImage(ASSETS.raw.scrollBrocadeR, sx + sw - borderW, sy + 14, borderW, fullH - 28);
    } else {
      ctx.fillStyle = '#b67d2d';
      ctx.fillRect(sx, sy, borderW, fullH);
      ctx.fillRect(sx + sw - borderW, sy, borderW, fullH);
    }

    // 卷轴内部排版基准 y0（固定展开中心感）
    const y0 = 43;

    // 1. 顶部大字标题：绝杀抠底 / 稳守底牌 + 朱砂大印
    ctx.fillStyle = '#201108';
    ctx.font = 'bold 42px "STKaiti", "Kaiti SC", "KaiTi", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(st.isKouDi ? '绝杀抠底' : '稳守底牌', W / 2 - 16, y0 + 68);

    // 朱砂方印
    ctx.fillStyle = '#be2418';
    roundRectPath(ctx, W / 2 + 86, y0 + 44, 42, 42, 4);
    ctx.fill();
    ctx.strokeStyle = '#f8e6be';
    ctx.lineWidth = 1.2;
    roundRectPath(ctx, W / 2 + 89, y0 + 47, 36, 36, 2);
    ctx.stroke();
    ctx.fillStyle = '#fff3db';
    ctx.font = 'bold 13.5px "STKaiti", "Kaiti SC", serif';
    ctx.fillText(st.isKouDi ? '奇袭' : '守庄', W / 2 + 107, y0 + 58);
    ctx.fillText('大捷', W / 2 + 107, y0 + 74);

    ctx.fillStyle = '#6b3b18';
    ctx.font = 'bold 12.5px "STKaiti", "Kaiti SC", serif';
    ctx.fillText(`末墩由【${st.lastWinnerName}】斩获，底牌加奖 +${st.bottomBonus} 墩！`, W / 2, y0 + 104);

    // 2. 顶部暗木金框盒：揭晓本局 3 张底牌（金光辉映）
    roundRectPath(ctx, sx + 34, y0 + 118, sw - 68, 168, 8);
    ctx.fillStyle = '#22150e';
    ctx.fill();
    ctx.strokeStyle = '#d49d42';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    G.bottomCards.forEach((c, idx) => {
      const cw = 46, ch = 142;
      const bx = W / 2 + (idx - 1) * 72 - cw / 2;
      drawCardSprite(ctx, c.id, bx, y0 + 131, cw, ch, false, true);
    });

    // 3. 三家名次榜单（复用图 5 金银铜奖章 + 真实人物圆像 + 合规竹筹/星章图标）
    const medalKeys = ['medal1', 'medal2', 'medal3'];
    st.ranked.forEach((p, rankIdx) => {
      const ry = y0 + 298 + rankIdx * 84;
      roundRectPath(ctx, sx + 34, ry, sw - 68, 74, 7);
      ctx.fillStyle = p.idx === 0 ? 'rgba(202,146,52,0.22)' : 'rgba(90,56,26,0.08)';
      ctx.fill();
      ctx.strokeStyle = p.idx === 0 ? '#b6741a' : 'rgba(90,56,26,0.34)';
      ctx.lineWidth = p.idx === 0 ? 1.8 : 1;
      ctx.stroke();

      // 金银铜月桂奖章
      const mImg = ASSETS.raw[medalKeys[rankIdx]];
      if (mImg) {
        ctx.drawImage(mImg, sx + 42, ry + 5, 50, 64);
      }

      // 好汉真实圆像
      const av = ASSETS.raw[`avatar_${p.heroKey}`];
      if (av) {
        ctx.drawImage(av, sx + 98, ry + 11, 52, 52);
      }

      // 姓名 + 庄标 + 够/刺评级
      ctx.fillStyle = '#241309';
      ctx.font = 'bold 16px "STKaiti", "Kaiti SC", serif';
      ctx.textAlign = 'left';
      ctx.fillText(p.name + (p.idx === G.dealerSeat ? ' (庄)' : ''), sx + 158, ry + 27);

      const tag = p.tricks >= 8 ? '【刺 · 大捷】' : (p.tricks >= 5 ? '【够 · 胜局】' : '【未够】');
      ctx.fillStyle = p.tricks >= 5 ? '#a21e14' : '#6c543c';
      ctx.font = 'bold 12px "STKaiti", "Kaiti SC", serif';
      ctx.fillText(tag, sx + 158, ry + 51);

      // 右侧合规竹筹 + 忠义星章 + 墩数
      drawBambooTallyIcon(ctx, sx + sw - 92, ry + 24);
      drawStarBadgeIcon(ctx, sx + sw - 64, ry + 24, 7.5);
      ctx.fillStyle = '#221208';
      ctx.font = 'bold 20px "STKaiti", "Kaiti SC", serif';
      ctx.textAlign = 'right';
      ctx.fillText(`${p.tricks} 墩`, sx + sw - 44, ry + 53);
    });

    // 本局合规战果汇总
    ctx.fillStyle = '#532f14';
    ctx.font = 'bold 12.5px "STKaiti", "Kaiti SC", serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      `${st.playerTitle} · 获赠竹筹 +${st.gainedTallies} · 忠义星章 +${st.gainedStars}`,
      W / 2, y0 + 566
    );

    // 底部复用图 5 浪花云纹「再来一局」原画按钮 + 返回大厅
    if (unfurl > 0.85) {
      addBtn(ctx, 'settle_again', sx + 38, y0 + 586, 206, 62, '再来一局', 'GOLD_RED', LSHP.startNewMatch, false, 'btnAgain');
      addBtn(ctx, 'settle_menu', sx + 254, y0 + 594, 114, 46, '返回大厅', 'BRONZE', () => {
        LSHP.sfx.playClick();
        G.screen = 'MENU';
      });
    }

    ctx.restore(); // 结束卷轴内容裁剪

    // 顶部 & 底部紫檀木卷轴杆（直接复用图 5 实木卷轴头）
    if (ASSETS.raw.scrollTop && ASSETS.raw.scrollBottom) {
      ctx.drawImage(ASSETS.raw.scrollTop, sx - 16, sy - 10, sw + 32, 44);
      ctx.drawImage(ASSETS.raw.scrollBottom, sx - 16, sy + curH - 34, sw + 32, 44);
    } else {
      ctx.fillStyle = '#3b1d0f';
      roundRectPath(ctx, sx - 10, sy - 6, sw + 20, 18, 6);
      ctx.fill();
      roundRectPath(ctx, sx - 10, sy + curH - 12, sw + 20, 18, 6);
      ctx.fill();
    }

    ctx.restore();
  }

  // =========================================================================
  // 画面四：「掀牌吃墩 · 猛虎啸林」水墨金虎暴击特效层（复用图 4 金焰猛虎 + 牌匾）
  // =========================================================================
  function renderTigerVfxLayer(ctx) {
    const v = G.tigerVfx;
    if (!v.active) return;

    const alpha = v.t < 0.12 ? v.t / 0.12 : (v.t > 0.80 ? (1 - v.t) / 0.20 : 1);
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

    // 1. 水墨暗场聚光 + 初瞬金焰闪光（Hit-Flash）
    ctx.fillStyle = 'rgba(7,3,1,0.58)';
    ctx.fillRect(0, 44, W, H - 44);
    if (v.t < 0.15) {
      const flashA = (1 - v.t / 0.15) * 0.28;
      ctx.fillStyle = `rgba(255,224,140,${flashA.toFixed(3)})`;
      ctx.fillRect(0, 44, W, H - 44);
    }

    // 2. 放射状水墨金芒速度线（围绕猛虎爆发中心）
    const cx = W / 2, cy = H * 0.305;
    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2 + v.t * 0.22;
      const rIn = 78 + (i % 3) * 16 + v.t * 32;
      const rOut = 210 + (i % 4) * 32 + v.t * 70;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,212,96,0.22)' : 'rgba(220,64,28,0.18)';
      ctx.lineWidth = i % 3 === 0 ? 2.4 : 1.2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * rIn, Math.sin(ang) * rIn);
      ctx.lineTo(Math.cos(ang) * rOut, Math.sin(ang) * rOut);
      ctx.stroke();
    }
    ctx.restore();

    // 3. 双层水墨暗金径向冲击光爆（无缝托底金虎立绘）
    const rad = 64 + v.t * 225;
    const rg = ctx.createRadialGradient(cx, cy, 14, cx, cy, rad);
    rg.addColorStop(0, 'rgba(255,224,116,0.78)');
    rg.addColorStop(0.45, 'rgba(208,58,20,0.34)');
    rg.addColorStop(0.8, 'rgba(32,12,4,0.14)');
    rg.addColorStop(1, 'rgba(12,5,2,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();

    // 4. 咆哮水墨金虎立绘（弹性扑击缩放 + 柔和羽化融入暗场）
    if (ASSETS.raw.tigerSpirit) {
      const bounce = v.t < 0.20
        ? 0.62 + 0.48 * Math.sin((v.t / 0.20) * Math.PI * 0.5)
        : 1.06 + (v.t - 0.20) * 0.08;
      const tw = 348 * bounce;
      const th = 238 * bounce;
      ctx.save();
      ctx.translate(cx + 6, H * 0.292);
      ctx.drawImage(ASSETS.raw.tigerSpirit, -tw / 2, -th / 2, tw, th);
      ctx.restore();
    }

    // 5. 纯中文狂草副标题（带暗金描边光晕）
    ctx.save();
    ctx.translate(W / 2, H * 0.415);
    ctx.font = 'bold 17.5px "STKaiti", "Kaiti SC", "KaiTi", serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(255,190,60,0.6)';
    ctx.shadowBlur = 10;
    ctx.strokeStyle = '#220902';
    ctx.lineWidth = 4.5;
    ctx.strokeText(v.sub, 0, 0);
    ctx.fillStyle = '#ffe994';
    ctx.fillText(v.sub, 0, 0);
    ctx.restore();

    // 6. 中央主横幅：掀牌吃墩复用原画流苏牌匾；特殊牌型渲染明代双金线雕花朱砂金匾 + 流光 + 朱砂小印
    const bw = 310, bh = 148;
    const by = H * 0.41;
    const bScale = v.t < 0.16
      ? 0.68 + 0.44 * Math.sin((v.t / 0.16) * Math.PI * 0.5)
      : (v.t < 0.24 ? 1.12 - ((v.t - 0.16) / 0.08) * 0.12 : 1.0);

    if (v.useBannerImg && ASSETS.raw.bannerXianpai) {
      ctx.save();
      ctx.translate(W / 2, by + bh / 2);
      ctx.scale(bScale, bScale);
      ctx.drawImage(ASSETS.raw.bannerXianpai, -bw / 2, -bh / 2, bw, bh);
      ctx.restore();
    } else {
      const pbw = 292, pbh = 68;
      const pcx = W / 2, pcy = H * 0.482;
      ctx.save();
      ctx.translate(pcx, pcy);
      ctx.scale(bScale, bScale);

      // 左右锦缎金穗垂饰
      [-pbw / 2 + 6, pbw / 2 - 6].forEach(tx => {
        ctx.fillStyle = '#d99a32';
        ctx.fillRect(tx - 2, pbh / 2 - 2, 4, 22);
        ctx.fillStyle = '#b92618';
        ctx.beginPath();
        ctx.moveTo(tx - 5, pbh / 2 + 18);
        ctx.lineTo(tx + 5, pbh / 2 + 18);
        ctx.lineTo(tx + 3, pbh / 2 + 34);
        ctx.lineTo(tx - 3, pbh / 2 + 34);
        ctx.closePath();
        ctx.fill();
      });

      // 朱砂漆金主体牌匾
      ctx.shadowColor = 'rgba(255,176,48,0.72)';
      ctx.shadowBlur = 22;
      roundRectPath(ctx, -pbw / 2, -pbh / 2, pbw, pbh, 12);
      const bg = ctx.createLinearGradient(0, -pbh / 2, 0, pbh / 2);
      bg.addColorStop(0, '#d1331e');
      bg.addColorStop(0.5, '#96190d');
      bg.addColorStop(1, '#550b05');
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.shadowBlur = 0;

      // 牌匾斜向鎏金流光扫过
      ctx.save();
      roundRectPath(ctx, -pbw / 2 + 2, -pbh / 2 + 2, pbw - 4, pbh - 4, 10);
      ctx.clip();
      const sweepX = -pbw * 0.8 + v.t * pbw * 2.2;
      ctx.translate(sweepX, 0);
      ctx.rotate(0.32);
      const swg = ctx.createLinearGradient(-34, 0, 34, 0);
      swg.addColorStop(0, 'rgba(255,244,196,0)');
      swg.addColorStop(0.5, 'rgba(255,244,196,0.34)');
      swg.addColorStop(1, 'rgba(255,244,196,0)');
      ctx.fillStyle = swg;
      ctx.fillRect(-36, -pbh, 72, pbh * 2);
      ctx.restore();

      // 外粗金框 + 内细回纹金线
      roundRectPath(ctx, -pbw / 2, -pbh / 2, pbw, pbh, 12);
      ctx.strokeStyle = '#ffe082';
      ctx.lineWidth = 3;
      ctx.stroke();

      roundRectPath(ctx, -pbw / 2 + 5, -pbh / 2 + 5, pbw - 10, pbh - 10, 8);
      ctx.strokeStyle = 'rgba(255,222,128,0.58)';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // 四角古风雕金铆钉装饰
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
        ctx.fillStyle = '#ffe28a';
        ctx.beginPath();
        ctx.arc(sx * (pbw / 2 - 13), sy * (pbh / 2 - 13), 2.8, 0, Math.PI * 2);
        ctx.fill();
      });

      // 书法烫金大字（带深墨立体浮雕）
      ctx.font = 'bold 34px "STKaiti", "Kaiti SC", "KaiTi", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(28,6,2,0.75)';
      ctx.fillText(v.title, -8, 3);
      ctx.strokeStyle = '#471206';
      ctx.lineWidth = 2.5;
      ctx.strokeText(v.title, -10, 1);
      ctx.fillStyle = '#fff5d0';
      ctx.fillText(v.title, -10, 1);

      // 右侧朱砂小篆方印
      const sealX = pbw / 2 - 42, sealY = -14;
      ctx.fillStyle = '#d92a1c';
      roundRectPath(ctx, sealX, sealY, 26, 26, 3);
      ctx.fill();
      ctx.strokeStyle = '#ffdf88';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#fff4d2';
      ctx.font = 'bold 14px "STKaiti", "Kaiti SC", serif';
      const sealChar = v.title.includes('抠') ? '绝' : ((v.title.includes('摆') || v.title.includes('破')) ? '破' : '煞');
      ctx.fillText(sealChar, sealX + 13, sealY + 13.5);

      ctx.restore();
    }

    ctx.globalAlpha = 1;
    ctx.restore();
  }

  // =========================================================================
  // 飞行卡牌 & 冲击波 & 粒子与浮尘
  // =========================================================================
  function renderFlightsAndFx(ctx, now) {
    // 冲击波
    G.shockwaves.forEach(sw => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, sw.life * 0.65);
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 3 * sw.life;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.restore();
    });

    // 飞行卡牌
    G.flights.forEach(f => {
      if (f.delay > 0) return;
      const p = Math.min(1, f.t);
      const ease = 1 - Math.pow(1 - p, 3);
      const x = f.x0 + (f.x1 - f.x0) * ease;
      const y = f.y0 + (f.y1 - f.y0) * ease + Math.sin(p * Math.PI) * f.arc;
      const w = f.w0 + (f.w1 - f.w0) * ease;
      const h = f.h0 + (f.h1 - f.h0) * ease;
      const flip = f.flipMid ? p : 1;
      drawCardSprite(ctx, f.cardId, x, y, w, h, f.faceDown, false, flip);
    });

    // 烛光浮尘
    G.embers.forEach(em => {
      const a = 0.18 + 0.24 * Math.sin(now * 0.004 + em.phase);
      ctx.fillStyle = `rgba(255,212,118,${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(em.x, em.y, em.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // 朱砂金箔花瓣粒子
    G.particles.forEach(p => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.col;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.restore();
    });

    // 吃墩飘字（带暗金胶囊描边，绝不与手牌重叠）
    G.floatingTexts.forEach(ft => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.life);
      roundRectPath(ctx, ft.x - 42, ft.y - 17, 84, 30, 15);
      ctx.fillStyle = 'rgba(28,12,5,0.82)';
      ctx.fill();
      ctx.strokeStyle = '#ffd76a';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.font = 'bold 20px "STKaiti", "Kaiti SC", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = ft.col;
      ctx.fillText(ft.text, ft.x, ft.y - 1);
      ctx.globalAlpha = 1;
      ctx.restore();
    });

    // 猛虎暴击全屏层
    renderTigerVfxLayer(ctx);

    // 轻提示条（叫庄阶段稳居底部空栏，行牌/埋底阶段居手牌区正上方，绝不遮挡头像与按钮）
    if (G.toast.timer > 0 && !G.modal && !G.tigerVfx.active) {
      const a = Math.min(1, G.toast.timer / 20);
      const ty = (G.phase === 'BID' || G.phase === 'REVEAL_BOTTOM' || G.phase === 'DEAL') ? 746 : 394;
      ctx.save();
      ctx.globalAlpha = a;
      roundRectPath(ctx, 18, ty, W - 36, 28, 14);
      ctx.fillStyle = 'rgba(20,10,5,0.92)';
      ctx.fill();
      ctx.strokeStyle = '#dfa94e';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#ffe8a8';
      ctx.font = 'bold 11.5px "STKaiti", "Kaiti SC", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(G.toast.text, W / 2, ty + 14.5);
      ctx.globalAlpha = 1;
      ctx.restore();
    }
  }

  // =========================================================================
  // 弹窗系统：48张真牌谱（支持点击放大细看！）/ 规则 / 战绩 / 设置
  // =========================================================================
  function renderModal(ctx) {
    if (!G.modal) return;
    ctx.fillStyle = 'rgba(6,3,1,0.8)';
    ctx.fillRect(0, 0, W, H);

    const mx = 18, my = 42, mw = W - 36, mh = H - 84;
    ctx.save();
    roundRectPath(ctx, mx, my, mw, mh, 10);
    const bg = ctx.createLinearGradient(mx, my, mx, my + mh);
    bg.addColorStop(0, '#f3e4c3');
    bg.addColorStop(1, '#dfc590');
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = '#9c682b';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    addBtn(ctx, 'close_modal', mx + mw - 76, my + 12, 64, 30, '✕ 关闭', 'BRONZE', () => {
      LSHP.sfx.playClick();
      inspectedCardDef = null;
      G.modal = null;
    });

    ctx.fillStyle = '#24130a';
    ctx.font = 'bold 21px "STKaiti", "Kaiti SC", serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    if (G.modal === 'CODEX') {
      ctx.fillText('📜 陕西花花牌 · 48张真牌谱', mx + 16, my + 27);
      ctx.fillStyle = '#653e1d';
      ctx.font = '11.5px "STKaiti", "Kaiti SC", serif';
      ctx.fillText('4种双张稀缺牌(8) + 10种四张常驻牌(40) = 48张（点击单牌可放大细看）', mx + 16, my + 51);

      if (inspectedCardDef) {
        // 单牌放大特写赏析视图
        const d = inspectedCardDef;
        drawCardSprite(ctx, d.id, W / 2 - 58, my + 78, 116, 360, false, d.count === 2);
        ctx.fillStyle = '#221208';
        ctx.font = 'bold 22px "STKaiti", "Kaiti SC", serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${d.name} · ${d.title} ${d.hero}`, W / 2, my + 468);
        ctx.fillStyle = '#8e1f15';
        ctx.font = 'bold 14px "STKaiti", "Kaiti SC", serif';
        ctx.fillText(`牌库 ${d.count} 张  |  基准牌力 ${d.rank}  |  ${d.cat}`, W / 2, my + 498);
        ctx.fillStyle = '#482b15';
        ctx.font = '13.5px "STKaiti", "Kaiti SC", serif';
        ctx.fillText(d.desc, W / 2, my + 530);
        addBtn(ctx, 'codex_back_grid', W / 2 - 74, my + mh - 56, 148, 38, '← 返回牌谱总览', 'GOLD_RED', () => {
          LSHP.sfx.playClick();
          inspectedCardDef = null;
        });
      } else {
        const perPage = 7;
        const slice = CARD_DEFS.slice(G.codexPage * perPage, (G.codexPage + 1) * perPage);
        slice.forEach((def, i) => {
          const col = i % 4;
          const row = Math.floor(i / 4);
          const cx = mx + 18 + col * 96;
          const cy = my + 70 + row * 268;
          drawCardSprite(ctx, def.id, cx + 10, cy, 62, 192, false, def.count === 2);
          addBtn(ctx, `inspect_${def.id}`, cx + 6, cy, 70, 224, '', 'INVISIBLE', () => {
            LSHP.sfx.playClick();
            inspectedCardDef = def;
          });
          ctx.fillStyle = '#24130a';
          ctx.font = 'bold 12px "STKaiti", "Kaiti SC", serif';
          ctx.textAlign = 'center';
          ctx.fillText(`${def.name}(${def.count}张)`, cx + 41, cy + 206);
          ctx.fillStyle = '#6a4424';
          ctx.font = '10.5px "STKaiti", "Kaiti SC", serif';
          ctx.fillText(`力${def.rank}·${def.hero}`, cx + 41, cy + 222);
        });
        if (G.codexPage === 1) {
          const cx = mx + 18 + 3 * 96;
          const cy = my + 70 + 268;
          drawCardSprite(ctx, 'tian', cx + 10, cy, 62, 192, true, false);
          ctx.fillStyle = '#24130a';
          ctx.font = 'bold 12px "STKaiti", serif';
          ctx.textAlign = 'center';
          ctx.fillText('暗漆菱纹牌背', cx + 41, cy + 206);
          ctx.fillStyle = '#6a4424';
          ctx.font = '10.5px "STKaiti", serif';
          ctx.fillText('暗扣/暗底专用', cx + 41, cy + 222);
        }

        addBtn(ctx, 'codex_p0', mx + 64, my + mh - 52, 128, 38, '第 1 页 (上七种)', G.codexPage === 0 ? 'GOLD_RED' : 'BRONZE', () => {
          LSHP.sfx.playClick();
          G.codexPage = 0;
        });
        addBtn(ctx, 'codex_p1', mx + 216, my + mh - 52, 128, 38, '第 2 页 (下七种)', G.codexPage === 1 ? 'GOLD_RED' : 'BRONZE', () => {
          LSHP.sfx.playClick();
          G.codexPage = 1;
        });
      }
    } else if (G.modal === 'RULES') {
      ctx.fillText('⚖️ 三人十五张留三底 · 牌局规则', mx + 16, my + 27);
      const lines = [
        '【一、严格 48 张真牌】15 × 3 + 3 = 48 张窄长条纸骨牌：',
        '  · 双张稀缺强牌（各2张）：天牌、红八、卧牛、猛虎',
        '  · 四张常驻点牌（各4张）：人牌、和牌、梅十、长三、',
        '    板凳、斧头、红头、高脚七、铜锤六、毛驴',
        '',
        '【二、叫掀与埋三底】',
        '  开局可用【天眼窥底】先翻看 1 张暗底，再决定是否',
        '  【叫掀坐庄】。庄家亮底收齐 18 张后，埋 3 张废牌作底。',
        '',
        '【三、陕西花花牌核心牌型与克制】',
        '  · 四张量子：4 张同牌（四张至尊，横扫全场）',
        '  · 三伏炸牌：3 张同牌（强力三张组合）',
        '  · 正宗摆阵：梅十 + 长三 + 板凳（专克【毛驴三伏】！）',
        '  · 喜对至尊：天牌 + 红八（压制一切双牌对子）',
        '  · 牛虎双煞：卧牛 + 猛虎（强力双兽，仅次喜对）',
        '  · 双牌对子 / 单张比拼：同张数按牌谱牌力压制。',
        '',
        '【四、便捷选牌与掀/扣】',
        '  点击组合角标或双击手牌可一键全选整组！跟牌时牌大',
        '  点【掀牌】吃墩，牌小或留大牌点【暗扣】垫同张数废牌。',
        '',
        '【五、够 · 刺 与 绝杀抠底】',
        '  满 5 墩为【够】，满 8 墩为【刺(大捷)】。末墩若由闲家',
        '  掀牌获胜，触发【绝杀抠底】，赢取双倍/三倍底牌墩！'
      ];
      ctx.fillStyle = '#2c180c';
      ctx.font = '13px "STKaiti", "Kaiti SC", serif';
      lines.forEach((ln, idx) => {
        ctx.fillText(ln, mx + 18, my + 66 + idx * 25.5);
      });
    } else if (G.modal === 'STATS') {
      ctx.fillText('🏆 梁山切磋战绩册', mx + 16, my + 27);
      const winRate = LSHP.stats.games > 0 ? Math.round((LSHP.stats.wins / LSHP.stats.games) * 100) : 0;
      const items = [
        ['累计切磋局数', `${LSHP.stats.games} 局`],
        ['够墩胜率', `${LSHP.stats.wins} 胜 (${winRate}%)`],
        ['八墩大捷（刺）', `${LSHP.stats.ciCount} 次`],
        ['末墩绝杀抠底', `${LSHP.stats.kouDiCount} 次`],
        ['累计忠义星章', `${LSHP.stats.stars} 枚`],
        ['累计荣誉竹筹', `${LSHP.stats.tallies} 根`]
      ];
      items.forEach(([k, v], i) => {
        const ry = my + 74 + i * 74;
        roundRectPath(ctx, mx + 22, ry, mw - 44, 58, 8);
        ctx.fillStyle = 'rgba(128,82,36,0.12)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(128,82,36,0.34)';
        ctx.stroke();
        ctx.fillStyle = '#4a2b14';
        ctx.font = 'bold 16px "STKaiti", serif';
        ctx.textAlign = 'left';
        ctx.fillText(k, mx + 40, ry + 29);
        ctx.fillStyle = '#9e2116';
        ctx.font = 'bold 19px "STKaiti", serif';
        ctx.textAlign = 'right';
        ctx.fillText(v, mx + mw - 40, ry + 29);
      });
    } else if (G.modal === 'SETTINGS') {
      ctx.fillText('⚙ 牌局设置与好汉切换', mx + 16, my + 27);

      ctx.fillStyle = '#4d2d14';
      ctx.font = 'bold 15px "STKaiti", "Kaiti SC", serif';
      ctx.fillText('选择你的出战梁山好汉形象：', mx + 22, my + 82);

      // 宋江 vs 武松 双立绘卡片切换
      const heroes = [
        { key: 'songjiang', name: '及时雨 · 宋江', sub: '沉稳执掌天罡' },
        { key: 'wusong', name: '打虎行者 · 武松', sub: '猛虎啸林破阵' }
      ];
      heroes.forEach((h, i) => {
        const hx = mx + 26 + i * 184;
        const hy = my + 106;
        const active = LSHP.stats.playerHero === h.key;
        roundRectPath(ctx, hx, hy, 168, 176, 10);
        ctx.fillStyle = active ? 'rgba(184,42,26,0.16)' : 'rgba(92,58,28,0.08)';
        ctx.fill();
        ctx.strokeStyle = active ? '#be251a' : 'rgba(92,58,28,0.35)';
        ctx.lineWidth = active ? 2.4 : 1.2;
        ctx.stroke();

        const av = ASSETS.raw[`avatar_${h.key}`];
        if (av) ctx.drawImage(av, hx + 36, hy + 14, 96, 96);
        ctx.fillStyle = '#24130a';
        ctx.font = 'bold 16px "STKaiti", serif';
        ctx.textAlign = 'center';
        ctx.fillText(h.name, hx + 84, hy + 132);
        ctx.fillStyle = '#6e4522';
        ctx.font = '12px "STKaiti", serif';
        ctx.fillText(h.sub, hx + 84, hy + 154);

        addBtn(ctx, `pick_hero_${h.key}`, hx, hy, 168, 176, '', 'INVISIBLE', () => {
          LSHP.sfx.playClick();
          LSHP.stats.playerHero = h.key;
          LSHP.syncPlayerHero();
          LSHP.saveStats();
        });
      });

      // 音效、古风配乐、好汉语音与 AI 节奏开关
      ctx.textAlign = 'left';
      ctx.fillStyle = '#4d2d14';
      ctx.font = 'bold 15px "STKaiti", serif';
      ctx.fillText('全局音量：', mx + 26, my + 332);
      addBtn(ctx, 'set_mute', mx + 142, my + 312, 224, 38, LSHP.sfx.muted ? '🔇 已静音（点击开启）' : '🔊 已开启（点击静音）', LSHP.sfx.muted ? 'BRONZE' : 'JADE', () => {
        LSHP.sfx.toggleMute();
      });

      ctx.fillStyle = '#4d2d14';
      ctx.fillText('茶馆古乐：', mx + 26, my + 388);
      addBtn(ctx, 'set_bgm', mx + 142, my + 368, 224, 38, LSHP.sfx.bgmMuted ? '🎵 古筝已关（点击开启）' : '🎵 古筝播放（点击关闭）', LSHP.sfx.bgmMuted ? 'BRONZE' : 'JADE', () => {
        LSHP.sfx.playClick();
        LSHP.sfx.setBgmMuted(!LSHP.sfx.bgmMuted);
      });

      ctx.fillStyle = '#4d2d14';
      ctx.fillText('好汉语音：', mx + 26, my + 444);
      addBtn(ctx, 'set_voice', mx + 142, my + 424, 224, 38, LSHP.sfx.voiceMuted ? '🗣️ 语音已关（点击开启）' : '🗣️ 配音已开（点击试听）', LSHP.sfx.voiceMuted ? 'BRONZE' : 'JADE', () => {
        LSHP.sfx.playClick();
        LSHP.sfx.setVoiceMuted(!LSHP.sfx.voiceMuted);
        if (!LSHP.sfx.voiceMuted && !LSHP.sfx.muted) LSHP.sfx.playVoice('xianpai');
      });

      ctx.fillStyle = '#4d2d14';
      ctx.fillText('对局节奏：', mx + 26, my + 500);
      addBtn(ctx, 'set_speed', mx + 142, my + 480, 224, 38, LSHP.stats.fastAi ? '⚡ 畅快模式（切标准）' : '🍵 标准茶馆（切畅快）', LSHP.stats.fastAi ? 'GOLD_RED' : 'BRONZE', () => {
        LSHP.sfx.playClick();
        LSHP.stats.fastAi = !LSHP.stats.fastAi;
        LSHP.saveStats();
      });

      ctx.fillStyle = '#6c492a';
      ctx.font = '12px "STKaiti", serif';
      ctx.textAlign = 'center';
      ctx.fillText('提示：纯单机离线运行，所有战绩与偏好自动保存在本机设备。', W / 2, my + mh - 46);
    }

    ctx.restore();
  }

  function renderLoading(ctx) {
    ctx.fillStyle = '#140a05';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#f3dfb6';
    ctx.font = 'bold 28px "STKaiti", "Kaiti SC", serif';
    ctx.textAlign = 'center';
    ctx.fillText('梁山花牌局', W / 2, H * 0.43);
    ctx.fillStyle = '#cfa25c';
    ctx.font = '13px "STKaiti", "Kaiti SC", serif';
    ctx.fillText('正在装裱宣纸木刻真牌与古风画卷…', W / 2, H * 0.49);

    const bw = 240, bh = 10, bx = (W - bw) / 2, by = H * 0.54;
    roundRectPath(ctx, bx, by, bw, bh, 5);
    ctx.fillStyle = '#2d1a0f';
    ctx.fill();
    roundRectPath(ctx, bx, by, Math.max(10, bw * ASSETS.progress), bh, 5);
    ctx.fillStyle = '#e8b354';
    ctx.fill();
  }

  function renderFrame(ctx, now) {
    G.buttons = [];
    if (!ASSETS.loaded) {
      renderLoading(ctx);
      return;
    }

    ctx.save();
    if (G.shake > 0.25) {
      ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
    }

    if (G.screen === 'MENU') renderMenu(ctx, now);
    else if (G.screen === 'PLAY_TABLE') renderPlayTable(ctx, now);
    else if (G.screen === 'SETTLE') renderSettlement(ctx);

    renderFlightsAndFx(ctx, now);
    renderModal(ctx);
    ctx.restore();
  }

  LSHP.renderFrame = renderFrame;
  LSHP.setInspectedCard = setInspectedCard;
})(_rootRenderer.LSHP);
