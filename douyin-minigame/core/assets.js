// =========================================================================
// 素材加载与高精度离屏烘焙器（复用对话中的 5 张原画提取素材 + 14张木刻牌面）
// =========================================================================
const _rootAssets = typeof globalThis !== 'undefined' ? globalThis : (typeof GameGlobal !== 'undefined' ? GameGlobal : window);
_rootAssets.LSHP = _rootAssets.LSHP || {};

(function (LSHP) {
  'use strict';

  const RAW_IMAGE_MANIFEST = {
    lobbyBg: 'assets/extracted/lobby_bg.jpg',
    woodGrain: 'assets/extracted/wood_grain.jpg',
    slatePatch: 'assets/extracted/slate_patch.jpg',
    xuanPaper: 'assets/extracted/xuan_paper.jpg',
    cardBackLacquer: 'assets/extracted/card_back_lacquer.png',
    sealRedPeony: 'assets/extracted/seal_red_peony.png',
    tigerSpirit: 'assets/extracted/tiger_spirit.png',
    bannerXianpai: 'assets/extracted/banner_xianpai.png',
    btnAnkou: 'assets/extracted/btn_ankou.png',
    btnXianpai: 'assets/extracted/btn_xianpai.png',
    btnAgain: 'assets/extracted/btn_again.png',
    scrollTop: 'assets/extracted/scroll_top.png',
    scrollBottom: 'assets/extracted/scroll_bottom.png',
    scrollBrocadeL: 'assets/extracted/scroll_brocade_l.png',
    scrollBrocadeR: 'assets/extracted/scroll_brocade_r.png',
    medal1: 'assets/extracted/medal_1.png',
    medal2: 'assets/extracted/medal_2.png',
    medal3: 'assets/extracted/medal_3.png',
    avatar_songjiang: 'assets/extracted/avatar_songjiang.png',
    avatar_wusong: 'assets/extracted/avatar_wusong.png',
    avatar_luzhishen: 'assets/extracted/avatar_luzhishen.png',
    avatar_huarong: 'assets/extracted/avatar_huarong.png'
  };

  // 为全部 14 种陕西花花牌注册对应木刻版画
  LSHP.CARD_DEFS.forEach(def => {
    RAW_IMAGE_MANIFEST[`woodcut_${def.id}`] = `assets/extracted/woodcut_${def.id}.png`;
  });

  const ASSETS = {
    raw: {},
    cards: {},
    cardBack: null,
    tableBg: null,
    loaded: false,
    progress: 0
  };

  function roundRectPath(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  // 绘制传统骨牌半区圆点阵列 (1~6点精确排布，带骨窝暗影与珐琅光泽)
  function drawDominoHalf(ctx, cx, cy, w, h, count, colorType) {
    const col = colorType === 'R' ? '#c2261a' : '#1b1511';
    const hi = colorType === 'R' ? '#f57666' : '#5e524a';
    const r = Math.min(w, h) * 0.132;
    const dx = w * 0.255;
    const dy = h * 0.275;
    const coords = {
      1: [[0, 0]],
      2: [[0, -dy * 0.85], [0, dy * 0.85]],
      3: [[-dx * 0.82, -dy * 0.88], [0, 0], [dx * 0.82, dy * 0.88]],
      4: [[-dx, -dy * 0.82], [dx, -dy * 0.82], [-dx, dy * 0.82], [dx, dy * 0.82]],
      5: [[-dx, -dy * 0.85], [dx, -dy * 0.85], [0, 0], [-dx, dy * 0.85], [dx, dy * 0.85]],
      6: [[-dx, -dy], [dx, -dy], [-dx, 0], [dx, 0], [-dx, dy], [dx, dy]]
    }[count] || [[0, 0]];

    for (const [ox, oy] of coords) {
      const px = cx + ox;
      const py = cy + oy;
      // 凹陷骨窝微影
      ctx.fillStyle = 'rgba(55,30,12,0.24)';
      ctx.beginPath();
      ctx.arc(px + 0.8, py + 1.0, r * 1.12, 0, Math.PI * 2);
      ctx.fill();
      // 主色圆点
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
      // 温润高光
      ctx.fillStyle = hi;
      ctx.beginPath();
      ctx.arc(px - r * 0.28, py - r * 0.28, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 离屏烘焙单张 1:3.11 关中窄长条真牌（复用宣纸纹 + 木刻原画 + 红花方印 + 精准红黑点阵）
  function bakeSingleCard(def, dpr) {
    const w = 108, h = 336; // 高清基准尺寸 (1 : 3.11 关中窄长条真比例)
    const scale = Math.min(dpr, 2);
    const c = LSHP.env ? LSHP.env.createCanvas() : document.createElement('canvas');
    c.width = Math.round(w * scale);
    c.height = Math.round(h * scale);
    const ctx = c.getContext('2d');
    ctx.scale(scale, scale);

    // 1. 宣纸基底
    ctx.save();
    roundRectPath(ctx, 1, 1, w - 2, h - 2, 7);
    ctx.clip();

    const paperImg = ASSETS.raw.xuanPaper;
    if (paperImg) {
      ctx.drawImage(paperImg, 0, 0, w, h);
      // 温和做旧暖色调润色
      const tint = ctx.createLinearGradient(0, 0, w, h);
      tint.addColorStop(0, 'rgba(255,248,230,0.34)');
      tint.addColorStop(0.55, 'rgba(240,218,176,0.16)');
      tint.addColorStop(1, 'rgba(186,144,82,0.28)');
      ctx.fillStyle = tint;
      ctx.fillRect(0, 0, w, h);
    } else {
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#f7ebd1');
      bg.addColorStop(0.5, '#ecd8b0');
      bg.addColorStop(1, '#dfc38f');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
    }

    // 稀缺双张牌顶部淡金洒金光晕
    if (def.count === 2) {
      const glow = ctx.createLinearGradient(0, 0, 0, h * 0.42);
      glow.addColorStop(0, 'rgba(222,162,48,0.28)');
      glow.addColorStop(1, 'rgba(222,162,48,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h * 0.42);
    }

    // 2. 双墨线古版画外框与内框
    ctx.strokeStyle = def.count === 2 ? '#7d1f15' : '#2a1a10';
    ctx.lineWidth = 2.4;
    roundRectPath(ctx, 2, 2, w - 4, h - 4, 6);
    ctx.stroke();

    ctx.strokeStyle = def.count === 2 ? 'rgba(176,38,24,0.68)' : 'rgba(52,32,18,0.58)';
    ctx.lineWidth = 1.2;
    roundRectPath(ctx, 6.5, 6.5, w - 13, h - 13, 3.5);
    ctx.stroke();

    // 3. 上半区：传统红黑骨牌点阵室 (精确还原传统花花牌点数)
    const boxX = 10, boxY = 11, boxW = w - 20, boxH = 116;
    ctx.fillStyle = 'rgba(255,250,238,0.42)';
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeStyle = 'rgba(54,32,18,0.52)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(boxX, boxY, boxW, boxH);

    // 骨牌中腰横线
    ctx.beginPath();
    ctx.moveTo(boxX + 6, boxY + boxH / 2);
    ctx.lineTo(boxX + boxW - 6, boxY + boxH / 2);
    ctx.stroke();

    drawDominoHalf(ctx, w / 2, boxY + boxH * 0.25, boxW, boxH * 0.48, def.topPips[0], def.topPips[1]);
    drawDominoHalf(ctx, w / 2, boxY + boxH * 0.75, boxW, boxH * 0.48, def.botPips[0], def.botPips[1]);

    // 4. 中段：真实木刻版画（正片叠底融入宣纸纤维）+ 右上角竖排书法牌名
    const woodcut = ASSETS.raw[`woodcut_${def.id}`];
    if (woodcut) {
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      // 人物/神兽木刻居中偏左，留出右上角给经典竖排牌名
      ctx.drawImage(woodcut, 8, 134, 78, 114);
      ctx.globalCompositeOperation = 'source-over';
      ctx.restore();
    }

    // 右侧竖排古籍牌名（天牌 / 猛虎 / 卧牛 / 红八 ...）
    ctx.fillStyle = def.count === 2 ? '#8f1b13' : '#1f130c';
    ctx.font = 'bold 18px "STKaiti", "Kaiti SC", "KaiTi", "SimSun", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const nameChars = def.name.split('');
    const nameStartY = nameChars.length === 2 ? 156 : 148;
    const nameStep = nameChars.length === 2 ? 22 : 18;
    nameChars.forEach((ch, idx) => {
      ctx.fillText(ch, w - 21, nameStartY + idx * nameStep);
    });

    // 水浒将星名号横匾
    ctx.fillStyle = '#5b371d';
    ctx.font = 'bold 13px "STKaiti", "Kaiti SC", "KaiTi", serif';
    ctx.fillText(`· ${def.hero} ·`, w / 2, 257);

    // 5. 底段：真实朱砂牡丹红花印 / 墨黑方印 + 牌组标识
    const sealSz = 42;
    const sx = (w - sealSz) / 2;
    const sy = 268;
    const isRed = def.flower === 'RED';

    if (isRed && ASSETS.raw.sealRedPeony) {
      ctx.save();
      ctx.globalAlpha = 0.92;
      ctx.drawImage(ASSETS.raw.sealRedPeony, sx, sy, sealSz, sealSz);
      ctx.globalAlpha = 1;
      ctx.restore();
      // 右上角细小“红花”或牌组标
      ctx.fillStyle = '#a92016';
      ctx.font = 'bold 10.5px "STKaiti", "Kaiti SC", serif';
      ctx.fillText(def.cat, w / 2, sy + sealSz + 11);
    } else {
      const sealColor = def.flower === 'BLACK' ? '#2c1d14' : '#6b5642';
      ctx.strokeStyle = sealColor;
      ctx.lineWidth = 1.8;
      ctx.strokeRect(sx + 2, sy + 2, sealSz - 4, sealSz - 4);
      ctx.fillStyle = def.flower === 'BLACK' ? 'rgba(42,27,18,0.09)' : 'rgba(107,86,66,0.08)';
      ctx.fillRect(sx + 4, sy + 4, sealSz - 8, sealSz - 8);
      ctx.fillStyle = sealColor;
      ctx.font = 'bold 14px "STKaiti", "Kaiti SC", "KaiTi", serif';
      ctx.fillText(def.seal[0], w / 2 - 8, sy + 16);
      ctx.fillText(def.seal[1], w / 2 + 8, sy + 16);
      ctx.font = 'bold 11px "STKaiti", "Kaiti SC", serif';
      ctx.fillText(def.cat, w / 2, sy + 32);
      ctx.fillStyle = '#6b4828';
      ctx.font = 'bold 10.5px "STKaiti", "Kaiti SC", serif';
      ctx.fillText(def.flower === 'BLACK' ? '黑花' : '垫牌', w / 2, sy + sealSz + 11);
    }

    // 稀缺双张牌顶部金朱角标
    if (def.count === 2) {
      ctx.fillStyle = '#b9261b';
      ctx.beginPath();
      ctx.moveTo(w - 26, 6.5);
      ctx.lineTo(w - 6.5, 6.5);
      ctx.lineTo(w - 6.5, 26);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffebb3';
      ctx.font = 'bold 9.5px sans-serif';
      ctx.fillText('★', w - 12.5, 14);
    }

    ctx.restore();
    return c;
  }

  // 离屏烘焙雕漆菱纹牌背（直接复用图 3 透视矫正的真实暗红雕漆花纹）
  function bakeCardBack(dpr) {
    const w = 108, h = 336;
    const scale = Math.min(dpr, 2);
    const c = LSHP.env ? LSHP.env.createCanvas() : document.createElement('canvas');
    c.width = Math.round(w * scale);
    c.height = Math.round(h * scale);
    const ctx = c.getContext('2d');
    ctx.scale(scale, scale);

    ctx.save();
    roundRectPath(ctx, 1, 1, w - 2, h - 2, 7);
    ctx.clip();

    if (ASSETS.raw.cardBackLacquer) {
      ctx.drawImage(ASSETS.raw.cardBackLacquer, 0, 0, w, h);
      // 柔和暗红漆光泽包浆
      const sheen = ctx.createLinearGradient(0, 0, w, h);
      sheen.addColorStop(0, 'rgba(255,220,160,0.16)');
      sheen.addColorStop(0.5, 'rgba(0,0,0,0.04)');
      sheen.addColorStop(1, 'rgba(18,3,2,0.34)');
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, w, h);
    } else {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#6e1711');
      g.addColorStop(1, '#310604');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }

    // 描金双回纹框 + 中央漆金团花印
    ctx.strokeStyle = '#d7a44d';
    ctx.lineWidth = 2.2;
    roundRectPath(ctx, 2.5, 2.5, w - 5, h - 5, 6);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(232,184,96,0.55)';
    ctx.lineWidth = 1;
    roundRectPath(ctx, 7, 7, w - 14, h - 14, 3.5);
    ctx.stroke();

    // 中心团金暗印
    ctx.fillStyle = 'rgba(42,6,4,0.82)';
    ctx.strokeStyle = '#e0ae52';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f0c874';
    ctx.font = 'bold 17px "STKaiti", "Kaiti SC", "KaiTi", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('梁山', w / 2, h / 2 - 9);
    ctx.fillText('花牌', w / 2, h / 2 + 10);

    ctx.restore();
    return c;
  }

  // 离屏烘焙牌桌背景（融合图 2 深木案边 + 墨青暗花锦缎牌桌 + 描金角花）
  function bakeTableBg(W, H, dpr) {
    const scale = Math.min(dpr, 2);
    const c = LSHP.env ? LSHP.env.createCanvas() : document.createElement('canvas');
    c.width = Math.round(W * scale);
    c.height = Math.round(H * scale);
    const ctx = c.getContext('2d');
    ctx.scale(scale, scale);

    function safePattern(img) {
      try {
        return typeof ctx.createPattern === 'function' ? ctx.createPattern(img, 'repeat') : null;
      } catch (_) {
        return null;
      }
    }

    // 1. 外围紫檀木纹理底
    if (ASSETS.raw.woodGrain) {
      const pat = safePattern(ASSETS.raw.woodGrain);
      if (pat) {
        ctx.fillStyle = pat;
        ctx.fillRect(0, 0, W, H);
      } else {
        ctx.drawImage(ASSETS.raw.woodGrain, 0, 0, W, H);
      }
      ctx.fillStyle = 'rgba(18,9,5,0.48)';
      ctx.fillRect(0, 0, W, H);
    } else {
      ctx.fillStyle = '#1f1008';
      ctx.fillRect(0, 0, W, H);
    }

    // 2. 内嵌墨青云锦牌桌主区（呼应图 2 沉稳高级暗青桌面）
    const pad = 8;
    ctx.save();
    roundRectPath(ctx, pad, pad, W - pad * 2, H - pad * 2, 12);
    ctx.clip();

    const g = ctx.createRadialGradient(W * 0.5, H * 0.36, 20, W * 0.5, H * 0.45, H * 0.68);
    g.addColorStop(0, '#272a2c');
    g.addColorStop(0.55, '#191b1d');
    g.addColorStop(1, '#101012');
    ctx.fillStyle = g;
    ctx.fillRect(pad, pad, W - pad * 2, H - pad * 2);

    if (ASSETS.raw.slatePatch) {
      ctx.globalAlpha = 0.28;
      const sp = safePattern(ASSETS.raw.slatePatch);
      if (sp) {
        ctx.fillStyle = sp;
        ctx.fillRect(pad, pad, W - pad * 2, H - pad * 2);
      } else {
        ctx.drawImage(ASSETS.raw.slatePatch, pad, pad, W - pad * 2, H - pad * 2);
      }
      ctx.globalAlpha = 1;
    }

    // 暖烛微光顶晕
    const warm = ctx.createRadialGradient(W * 0.5, H * 0.31, 10, W * 0.5, H * 0.31, 210);
    warm.addColorStop(0, 'rgba(232,164,74,0.12)');
    warm.addColorStop(1, 'rgba(232,164,74,0)');
    ctx.fillStyle = warm;
    ctx.fillRect(0, 0, W, H);

    // 中央暗金聚义水印纹章
    ctx.save();
    ctx.translate(W / 2, H * 0.34);
    ctx.strokeStyle = 'rgba(218,172,94,0.09)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 64, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(218,172,94,0.08)';
    ctx.font = 'bold 28px "STKaiti", "Kaiti SC", "KaiTi", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('梁山花牌', 0, -10);
    ctx.font = '13px "STKaiti", "Kaiti SC", serif';
    ctx.fillText('陕西四十八张真牌', 0, 18);
    ctx.restore();
    ctx.restore();

    // 3. 紫檀镶金外框与四角回纹
    ctx.strokeStyle = 'rgba(208,162,84,0.52)';
    ctx.lineWidth = 1.6;
    roundRectPath(ctx, pad, pad, W - pad * 2, H - pad * 2, 12);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(208,162,84,0.2)';
    ctx.lineWidth = 1;
    roundRectPath(ctx, pad + 5, pad + 5, W - (pad + 5) * 2, H - (pad + 5) * 2, 9);
    ctx.stroke();

    return c;
  }

  function loadAllAssets(W, H, dpr, onProgress) {
    const entries = Object.entries(RAW_IMAGE_MANIFEST);
    let done = 0;

    return new Promise((resolve) => {
      const finishOne = () => {
        done++;
        ASSETS.progress = done / entries.length;
        if (onProgress) onProgress(ASSETS.progress);
        if (done >= entries.length) {
          rebuildBakedAssets(W, H, dpr);
          ASSETS.loaded = true;
          resolve(ASSETS);
        }
      };

      entries.forEach(([key, src]) => {
        const img = LSHP.env ? LSHP.env.createImage() : new Image();
        img.onload = () => {
          ASSETS.raw[key] = img;
          finishOne();
        };
        img.onerror = () => {
          console.warn('[Assets] fallback for missing:', src);
          ASSETS.raw[key] = null;
          finishOne();
        };
        img.src = LSHP.env ? LSHP.env.resolveAsset(src) : src;
      });
    });
  }

  function rebuildBakedAssets(W, H, dpr) {
    LSHP.CARD_DEFS.forEach(def => {
      ASSETS.cards[def.id] = bakeSingleCard(def, dpr);
    });
    ASSETS.cardBack = bakeCardBack(dpr);
    ASSETS.tableBg = bakeTableBg(W, H, dpr);
  }

  LSHP.ASSETS = ASSETS;
  LSHP.roundRectPath = roundRectPath;
  LSHP.loadAllAssets = loadAllAssets;
  LSHP.rebuildBakedAssets = rebuildBakedAssets;
})(_rootAssets.LSHP);
