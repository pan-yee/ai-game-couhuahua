// =========================================================================
// 游戏状态机、五阶段完整对局引擎 & 丝滑卡牌飞行/3D翻转/暴击粒子动效系统
// =========================================================================
const _rootEngine = typeof globalThis !== 'undefined' ? globalThis : (typeof GameGlobal !== 'undefined' ? GameGlobal : window);
_rootEngine.LSHP = _rootEngine.LSHP || {};

(function (LSHP) {
  'use strict';

  const W = 450;
  const H = 800;

  const STATS_KEY = 'liangshan_huahuapai_48_v2';
  const defaultStats = {
    games: 0,
    wins: 0,
    kouDiCount: 0,
    ciCount: 0,
    stars: 12,
    tallies: 120,
    playerHero: 'songjiang', // 可切换 songjiang / wusong
    fastAi: false
  };

  let stats = Object.assign({}, defaultStats);
  try {
    const saved = LSHP.env ? LSHP.env.getStorage(STATS_KEY) : JSON.parse(localStorage.getItem(STATS_KEY) || 'null');
    if (saved && typeof saved.games === 'number') {
      stats = Object.assign({}, defaultStats, saved);
    }
  } catch (_) {}

  function saveStats() {
    try {
      if (LSHP.env) LSHP.env.setStorage(STATS_KEY, stats);
      else localStorage.setItem(STATS_KEY, JSON.stringify(stats));
    } catch (_) {}
  }

  function reloadStats() {
    try {
      const saved = LSHP.env ? LSHP.env.getStorage(STATS_KEY) : null;
      if (saved && typeof saved.games === 'number') {
        Object.assign(stats, defaultStats, saved);
        syncPlayerHero();
      }
    } catch (_) {}
  }

  const G = {
    W, H,
    screen: 'MENU',     // MENU | PLAY_TABLE | SETTLE
    phase: 'IDLE',      // DEAL | BID | REVEAL_BOTTOM | BURY | TRICK_PLAY | TRICK_RESOLVE
    modal: null,        // null | 'CODEX' | 'RULES' | 'STATS' | 'SETTINGS'
    codexPage: 0,

    // UI 交互缓存
    buttons: [],
    handHitboxes: [],
    badgeHitboxes: [],
    hoverCardUid: null,

    // 粒子、烛火浮尘、飞行卡牌、冲击波、暴击特效
    embers: [],
    particles: [],
    shockwaves: [],
    floatingTexts: [],
    flights: [],        // { cardId, x0, y0, x1, y1, w0, h0, w1, h1, faceDown, flipMid, t, dur, delay, onDone }
    bottomFlips: [1, 1, 1], // 3D 翻牌角度动画值 (0..1)
    scrollUnfurl: 0,

    tigerVfx: { active: false, t: 0, title: '掀牌吃墩', sub: '猛虎啸林 · 连击破阵！', useBannerImg: true },
    shake: 0,
    toast: { text: '', timer: 0 },

    // 核心 48 张牌局数据
    deckTotal: 48,
    bottomCards: [],
    peekedIdx: -1,
    bottomRevealed: false,
    bottomMult: 1,
    dealerSeat: 0,      // 0: 玩家, 1: 花荣(右上), 2: 鲁智深(左上)
    turnSeat: 0,
    trickLeader: 0,
    trickNum: 1,
    wonTricksTotal: 0,
    currentBest: null,  // { seat, pat, cards }
    tablePlays: [null, null, null],
    actedCount: 0,
    settlement: null,
    matchId: 0,

    // 手牌视觉平滑插值字典 (uid -> { x, y, lift })
    handVisuals: {},

    seats: [
      { idx: 0, name: '梁山义士', title: '及时雨', heroKey: stats.playerHero, hand: [], tricks: 0, bubble: '', bubbleT: 0 },
      { idx: 1, name: '花荣', title: '小李广', heroKey: 'huarong', hand: [], tricks: 0, bubble: '', bubbleT: 0 },
      { idx: 2, name: '鲁智深', title: '花和尚', heroKey: 'luzhishen', hand: [], tricks: 0, bubble: '', bubbleT: 0 }
    ],
    selectedUids: new Set()
  };

  // 初始化烛火浮尘
  for (let i = 0; i < 32; i++) {
    G.embers.push({
      x: Math.random() * W,
      y: Math.random() * H,
      vx: (Math.random() - 0.35) * 0.25,
      vy: -0.22 - Math.random() * 0.45,
      r: 0.9 + Math.random() * 2.1,
      phase: Math.random() * Math.PI * 2
    });
  }

  function showToast(text, dur = 135) {
    G.toast.text = text;
    G.toast.timer = dur;
  }

  function setBubble(seatIdx, text) {
    G.seats[seatIdx].bubble = text;
    G.seats[seatIdx].bubbleT = 125;
  }

  function spawnShockwave(x, y, color = '#ffd26b', maxR = 110) {
    G.shockwaves.push({ x, y, r: 14, maxR, color, life: 1 });
  }

  function spawnPetals(x, y, count = 28) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.2 + Math.random() * 6.2;
      G.particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.5,
        size: 3.5 + Math.random() * 5.5,
        col: i % 3 === 0 ? '#cc261b' : (i % 3 === 1 ? '#ffd062' : '#f57e2a'),
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.2,
        life: 1,
        decay: 0.015 + Math.random() * 0.014
      });
    }
  }

  function triggerTigerVfx(title = '掀牌吃墩', sub = '猛虎啸林 · 威震梁山！', useBannerImg = false) {
    G.tigerVfx = { active: true, t: 0, title, sub, useBannerImg };
    G.shake = 13;
    LSHP.sfx.playTigerCombo();
    if (LSHP.env) LSHP.env.vibrate(true);
    spawnShockwave(W / 2, H * 0.35, '#ffcf5c', 180);
    spawnShockwave(W / 2, H * 0.35, '#cf2a1c', 130);
    spawnPetals(W / 2, H * 0.35, 38);
  }

  function addFlight(opts) {
    G.flights.push({
      cardId: opts.cardId,
      x0: opts.x0, y0: opts.y0,
      x1: opts.x1, y1: opts.y1,
      w0: opts.w0 || 40, h0: opts.h0 || 124,
      w1: opts.w1 || 40, h1: opts.h1 || 124,
      faceDown: !!opts.faceDown,
      flipMid: !!opts.flipMid,
      t: 0,
      dur: opts.dur || 320,
      delay: opts.delay || 0,
      arc: opts.arc || -28,
      onDone: opts.onDone || null
    });
  }

  function syncPlayerHero() {
    G.seats[0].heroKey = stats.playerHero;
    G.seats[0].name = stats.playerHero === 'wusong' ? '行者·武松' : '梁山义士';
    G.seats[0].title = stats.playerHero === 'wusong' ? '景阳打虎' : '及时雨';
  }

  // =========================================================================
  // 阶段 1：严格 48 张洗发牌（每人 15 张 + 3 张暗底，带流畅发牌飞入动画）
  // =========================================================================
  function startNewMatch() {
    LSHP.sfx.playCardSlap(true);
    syncPlayerHero();
    G.matchId++;
    const mid = G.matchId;

    const deck = LSHP.createShuffledDeck();
    G.deckTotal = deck.length; // 恒等于 48

    G.seats.forEach((s, idx) => {
      s.hand = deck.slice(idx * 15, (idx + 1) * 15);
      LSHP.sortHand(s.hand);
      s.tricks = 0;
      s.bubble = '';
      s.bubbleT = 0;
    });

    G.bottomCards = deck.slice(45, 48);
    G.peekedIdx = -1;
    G.bottomRevealed = false;
    G.bottomFlips = [1, 1, 1];
    G.bottomMult = computeBottomMult(G.bottomCards);
    G.selectedUids.clear();
    G.tablePlays = [null, null, null];
    G.currentBest = null;
    G.trickNum = 1;
    G.wonTricksTotal = 0;
    G.settlement = null;
    G.handVisuals = {};
    G.flights = [];
    G.screen = 'PLAY_TABLE';
    G.phase = 'DEAL';

    // 发牌动画：9 组飞牌从中央依次飞向三家与三张底牌
    const targets = [
      { x: W / 2, y: 580 },   // 玩家
      { x: W - 64, y: 100 },  // 花荣
      { x: 64, y: 100 }       // 鲁智深
    ];
    for (let i = 0; i < 9; i++) {
      const tgt = targets[i % 3];
      addFlight({
        cardId: 'tian',
        x0: W / 2 - 20, y0: 270,
        x1: tgt.x - 16, y1: tgt.y - 46,
        w0: 40, h0: 124,
        w1: 32, h1: 100,
        faceDown: true,
        dur: 280,
        delay: i * 48,
        arc: -24
      });
      setTimeout(() => {
        if (G.matchId === mid && G.screen === 'PLAY_TABLE') LSHP.sfx.playCardFlick();
      }, i * 50);
    }

    setTimeout(() => {
      if (G.matchId !== mid || G.screen !== 'PLAY_TABLE') return;
      G.phase = 'BID';
      showToast('48张发牌毕：三家各15张，中央留3暗底！可先【天眼窥底】再决是否叫掀');
    }, 640);
  }

  function computeBottomMult(cards) {
    const rareCount = cards.filter(c => c.count === 2).length;
    const redCount = cards.filter(c => c.flower === 'RED').length;
    if (rareCount >= 2) return 3;
    if (rareCount >= 1 || redCount >= 2) return 2;
    return 1;
  }

  // =========================================================================
  // 阶段 2：天眼窥底 + 叫掀坐庄 / 不掀让庄 + 亮底示众
  // =========================================================================
  function handlePeekBottom() {
    if (G.phase !== 'BID' || G.peekedIdx >= 0) return;
    G.peekedIdx = Math.floor(Math.random() * 3);
    G.bottomFlips[G.peekedIdx] = 0; // 触发 3D 水平翻转动画
    LSHP.sfx.playFlip();
    const c = G.bottomCards[G.peekedIdx];
    showToast(`天眼窥得底牌之一：【${c.name}（${c.hero} · 牌力${c.rank}）】！`, 155);
  }

  function handleBidDecision(playerBids) {
    if (G.phase !== 'BID') return;
    const mid = G.matchId;
    LSHP.sfx.playClick();

    if (playerBids) {
      G.dealerSeat = 0;
      setBubble(0, '叫掀坐庄！');
      setBubble(1, '请哥哥坐庄');
      setBubble(2, '洒家奉陪到底！');
    } else {
      const s1 = LSHP.evaluateHandStrength(G.seats[1].hand);
      const s2 = LSHP.evaluateHandStrength(G.seats[2].hand);
      G.dealerSeat = s1 >= s2 ? 1 : 2;
      setBubble(0, '不掀让庄');
      setBubble(G.dealerSeat, G.dealerSeat === 2 ? '洒家来叫掀坐庄！' : '小弟接庄，请赐教！');
    }

    // 陕西传统规矩：三张底牌依次 3D 翻转亮底示众
    G.bottomRevealed = true;
    G.phase = 'REVEAL_BOTTOM';
    G.bottomFlips = [0, -0.25, -0.5];
    LSHP.sfx.playFlip();
    if (typeof LSHP.sfx.playVoice === 'function') LSHP.sfx.playVoice('jiaoxian');
    showToast(`【${G.seats[G.dealerSeat].name}】坐庄！三张底牌亮底示众，即将收底埋三牌…`, 110);

    setTimeout(() => {
      if (G.matchId !== mid || G.screen !== 'PLAY_TABLE' || G.phase !== 'REVEAL_BOTTOM') return;
      const dealer = G.seats[G.dealerSeat];
      dealer.hand.push(...G.bottomCards);
      LSHP.sortHand(dealer.hand);
      LSHP.sfx.playCardSlap(false);

      if (G.dealerSeat === 0) {
        G.phase = 'BURY';
        G.selectedUids.clear();
        showToast('你已收3张底牌（现18张），请挑3张废牌埋底（可点【智能选废牌】）', 200);
      } else {
        const toBury = LSHP.pickLowestDiscard(dealer.hand, 3);
        const burySet = new Set(toBury.map(c => c.uid));
        G.bottomCards = toBury;
        dealer.hand = dealer.hand.filter(c => !burySet.has(c.uid));
        G.bottomMult = computeBottomMult(G.bottomCards);
        G.bottomRevealed = false;
        setBubble(G.dealerSeat, G.dealerSeat === 2 ? '三底埋妥，看招！' : '三底已埋，请看牌！');
        beginTrickPhase(G.dealerSeat);
      }
    }, 1450);
  }

  // =========================================================================
  // 阶段 3：庄家 18 选 3 埋底
  // =========================================================================
  function confirmPlayerBury() {
    if (G.phase !== 'BURY') return;
    const hand = G.seats[0].hand;
    const chosen = hand.filter(c => G.selectedUids.has(c.uid));
    if (chosen.length !== 3) {
      showToast('请准确选满 3 张手牌埋作底牌！');
      return;
    }
    LSHP.sfx.playCardSlap(true);
    chosen.forEach((c, idx) => {
      const vis = G.handVisuals[c.uid] || { x: W / 2 - 20, y: 560 };
      addFlight({
        cardId: c.id,
        x0: vis.x, y0: vis.y,
        x1: W / 2 + (idx - 1) * 32 - 14, y1: 68,
        w0: 44, h0: 136,
        w1: 28, h1: 86,
        faceDown: true,
        flipMid: true,
        dur: 320,
        delay: idx * 55
      });
    });

    G.bottomCards = chosen;
    G.seats[0].hand = hand.filter(c => !G.selectedUids.has(c.uid));
    G.selectedUids.clear();
    G.bottomMult = computeBottomMult(G.bottomCards);
    G.bottomRevealed = false;
    setBubble(0, '三底埋妥，开掀！');
    beginTrickPhase(0);
  }

  // =========================================================================
  // 阶段 4：十五墩同步掀牌压制 / 暗扣垫牌
  // =========================================================================
  function getSeatSlotCenter(seatIdx) {
    if (seatIdx === 0) return { x: W / 2, y: 326 };
    if (seatIdx === 1) return { x: W - 108, y: 264 };
    return { x: 108, y: 264 };
  }

  function getSeatOrigin(seatIdx) {
    if (seatIdx === 0) return { x: W / 2, y: 560 };
    if (seatIdx === 1) return { x: W - 56, y: 98 };
    return { x: 56, y: 98 };
  }

  function beginTrickPhase(leaderSeat) {
    const mid = G.matchId;
    G.phase = 'TRICK_PLAY';
    G.trickLeader = leaderSeat;
    G.turnSeat = leaderSeat;
    G.actedCount = 0;
    G.currentBest = null;
    G.tablePlays = [null, null, null];
    G.selectedUids.clear();

    if (G.turnSeat !== 0) {
      setTimeout(() => {
        if (G.matchId === mid) runAiTurn();
      }, stats.fastAi ? 360 : 620);
    } else {
      showToast('轮到你领出本墩！双击手牌或点角标可一键选整组牌型', 120);
    }
  }

  function executePlay(seatIdx, cards, isFaceDown, pat = null, specialCounter = null) {
    const mid = G.matchId;
    const seat = G.seats[seatIdx];
    const uidSet = new Set(cards.map(c => c.uid));
    seat.hand = seat.hand.filter(c => !uidSet.has(c.uid));

    const sc = getSeatSlotCenter(seatIdx);
    const origin = getSeatOrigin(seatIdx);
    const cw = 44, ch = 136;
    const step = Math.min(28, 86 / Math.max(1, cards.length));
    const totalW = cw + (cards.length - 1) * step;

    // 丝滑出牌飞入动画
    cards.forEach((card, k) => {
      const startPos = (seatIdx === 0 && G.handVisuals[card.uid])
        ? { x: G.handVisuals[card.uid].x, y: G.handVisuals[card.uid].y }
        : { x: origin.x - cw / 2, y: origin.y - ch / 2 };
      addFlight({
        cardId: card.id,
        x0: startPos.x, y0: startPos.y,
        x1: sc.x - totalW / 2 + k * step, y1: sc.y - ch / 2,
        w0: seatIdx === 0 ? 46 : 30, h0: seatIdx === 0 ? 142 : 92,
        w1: cw, h1: ch,
        faceDown: isFaceDown,
        flipMid: !isFaceDown && seatIdx !== 0,
        dur: 240,
        delay: k * 35,
        arc: seatIdx === 0 ? -34 : 18
      });
    });

    if (!isFaceDown && pat) {
      G.currentBest = { seat: seatIdx, pat, cards };
      const nowMs = LSHP.env ? LSHP.env.now() : Date.now();
      G.tablePlays[seatIdx] = { cards, faceDown: false, label: specialCounter || pat.shortLabel, arrivalT: nowMs + 210 };

      // 角色个性化台词气泡
      if (specialCounter === '摆阵克毛驴') {
        setBubble(seatIdx, '正宗摆阵，专克毛驴！');
      } else if (G.actedCount === 0) {
        if (seatIdx === 2) setBubble(2, `洒家先出${pat.shortLabel}！`);
        else if (seatIdx === 1) setBubble(1, `且看这手${pat.shortLabel}`);
        else setBubble(0, `领出${pat.shortLabel}！`);
      } else {
        if (seatIdx === 2) setBubble(2, '洒家掀翻你！');
        else if (seatIdx === 1) setBubble(1, '穿云破阵，掀牌！');
        else setBubble(0, '掀牌压制！');
      }

      LSHP.sfx.playCardSlap(pat.vfx || G.actedCount > 0);
      if (LSHP.env) LSHP.env.vibrate(pat.vfx);
      spawnShockwave(sc.x, sc.y, pat.vfx ? '#ffd15e' : '#d8a556', pat.vfx ? 96 : 64);

      const shouldTigerVfx =
        specialCounter === '摆阵克毛驴' ||
        pat.type === 'LIANGZI' ||
        pat.type === 'SANFU' ||
        pat.type === 'BAIZHEN' ||
        pat.type === 'XIDUI' ||
        pat.type === 'NIUHU' ||
        (G.actedCount > 0 && (pat.vfx || pat.count >= 2));

      if (shouldTigerVfx) {
        const useOfficialBanner = G.actedCount > 0 && !specialCounter;
        const vfxTitle = useOfficialBanner ? '掀牌吃墩' : (specialCounter || pat.shortLabel);
        const vfxSub = specialCounter === '摆阵克毛驴'
          ? '梅十长三板凳 · 死克草驴！'
          : (pat.type === 'NIUHU' ? '卧牛猛虎齐出 · 威震景阳！'
            : (pat.type === 'XIDUI' ? '天牌红八同辉 · 喜对至尊！'
              : (pat.type === 'LIANGZI' ? '四张量子降世 · 横扫八荒！' : '猛虎啸林 · 掀牌破阵！')));
        triggerTigerVfx(vfxTitle, vfxSub, useOfficialBanner);
        if (typeof LSHP.sfx.playVoice === 'function') {
          if (specialCounter === '摆阵克毛驴' || pat.type === 'BAIZHEN') LSHP.sfx.playVoice('baizhen');
          else if (pat.type === 'NIUHU') LSHP.sfx.playVoice('niuhu');
          else LSHP.sfx.playVoice('xianpai');
        }
      }
    } else {
      const nowMs = LSHP.env ? LSHP.env.now() : Date.now();
      G.tablePlays[seatIdx] = { cards, faceDown: true, label: `暗扣 ×${cards.length}`, arrivalT: nowMs + 210 };
      if (seatIdx === 2) setBubble(2, `暗扣${cards.length}张，暂避锋芒`);
      else if (seatIdx === 1) setBubble(1, `暗扣${cards.length}张，待机而动`);
      else setBubble(0, `暗扣 ${cards.length} 张`);
      LSHP.sfx.playCardSlap(false);
    }

    G.actedCount++;
    if (G.actedCount >= 3) {
      G.phase = 'TRICK_RESOLVE';
      setTimeout(() => {
        if (G.matchId === mid) resolveCurrentTrick();
      }, stats.fastAi ? 760 : 1020);
    } else {
      G.turnSeat = (G.turnSeat + 1) % 3;
      if (G.turnSeat !== 0) {
        setTimeout(() => {
          if (G.matchId === mid) runAiTurn();
        }, stats.fastAi ? 380 : 640);
      }
    }
  }

  function runAiTurn() {
    if (G.screen !== 'PLAY_TABLE' || G.phase !== 'TRICK_PLAY' || G.turnSeat === 0) return;
    const seat = G.seats[G.turnSeat];
    if (seat.hand.length === 0) return;
    const move = LSHP.decideAiMove(G.turnSeat, seat.hand, G.currentBest, G.dealerSeat === G.turnSeat);
    executePlay(G.turnSeat, move.cards, move.faceDown, move.pat, move.specialCounter || null);
  }

  function resolveCurrentTrick() {
    const mid = G.matchId;
    if (G.screen !== 'PLAY_TABLE') return;
    const winnerIdx = G.currentBest.seat;
    const trickWorth = G.currentBest.pat.count;
    G.seats[winnerIdx].tricks += trickWorth;
    G.wonTricksTotal += trickWorth;
    LSHP.sfx.playTrickCollect();

    // 所有桌面牌弧线飞向赢家收墩
    const winPos = getSeatOrigin(winnerIdx);
    G.tablePlays.forEach((play, sIdx) => {
      if (!play) return;
      const sc = getSeatSlotCenter(sIdx);
      play.cards.forEach((card, k) => {
        addFlight({
          cardId: card.id,
          x0: sc.x - 20 + k * 14, y0: sc.y - 60,
          x1: winPos.x - 14, y1: winPos.y - 44,
          w0: 42, h0: 130,
          w1: 24, h1: 74,
          faceDown: play.faceDown,
          dur: 340,
          delay: k * 25,
          arc: -20
        });
      });
    });

    G.floatingTexts.push({
      x: winnerIdx === 0 ? W / 2 : (winnerIdx === 1 ? W - 66 : 66),
      y: winnerIdx === 0 ? 374 : 158,
      text: `+${trickWorth}墩`,
      col: '#ffd76a',
      life: 1
    });

    G.tablePlays = [null, null, null];

    if (G.seats[0].hand.length === 0) {
      setTimeout(() => {
        if (G.matchId === mid) finishMatch(winnerIdx);
      }, 460);
    } else {
      G.trickNum++;
      showToast(`【${G.seats[winnerIdx].name}】吃下 ${trickWorth} 墩，获得下一轮领牌权！`, 95);
      setTimeout(() => {
        if (G.matchId === mid) beginTrickPhase(winnerIdx);
      }, 420);
    }
  }

  // =========================================================================
  // 阶段 5：末墩绝杀抠底 / 稳守底牌 + 够(5墩) / 刺(8墩) 结算
  // =========================================================================
  function finishMatch(lastTrickWinner) {
    const isKouDi = lastTrickWinner !== G.dealerSeat;
    const bottomBonus = isKouDi ? 3 * G.bottomMult : 3;
    G.seats[lastTrickWinner].tricks += bottomBonus;
    G.bottomRevealed = true;

    const ranked = [...G.seats].sort((a, b) => {
      if (b.tricks !== a.tricks) return b.tricks - a.tricks;
      return a.idx === lastTrickWinner ? -1 : 1;
    });
    const playerTricks = G.seats[0].tricks;
    const playerWon = ranked[0].idx === 0 || playerTricks >= 5;
    const playerTitle = playerTricks >= 8
      ? '刺 · 威震梁山'
      : (playerTricks >= 5 ? '够 · 旗开得胜' : '未够 · 择日再战');
    const gainedTallies = Math.max(12, playerTricks * 8 + (isKouDi && lastTrickWinner === 0 ? 30 : 0));
    const gainedStars = playerTricks >= 8 ? 3 : (playerTricks >= 5 ? 2 : 1);

    stats.games += 1;
    if (playerWon) stats.wins += 1;
    if (playerTricks >= 8) stats.ciCount += 1;
    if (isKouDi && lastTrickWinner === 0) stats.kouDiCount += 1;
    stats.tallies += gainedTallies;
    stats.stars += gainedStars;
    saveStats();

    G.settlement = {
      isKouDi,
      lastWinnerSeat: lastTrickWinner,
      lastWinnerName: G.seats[lastTrickWinner].name,
      bottomBonus,
      ranked,
      playerTitle,
      playerWon,
      gainedTallies,
      gainedStars
    };
    G.scrollUnfurl = 0;
    G.screen = 'SETTLE';
    if (LSHP.env) {
      LSHP.env.reportEvent('match_complete', {
        tricks: playerTricks,
        won: playerWon ? 1 : 0,
        koudi: isKouDi && lastTrickWinner === 0 ? 1 : 0
      });
    }
    if (isKouDi && lastTrickWinner === 0) {
      triggerTigerVfx('绝杀抠底', `末墩奇袭 · 狂揽 +${bottomBonus} 底牌墩！`, false);
    }
    LSHP.sfx.playWinFanfare(playerWon);
    if (typeof LSHP.sfx.playVoice === 'function') {
      LSHP.sfx.playVoice(isKouDi ? 'koudi' : 'shoudi');
    }
  }

  // =========================================================================
  // 玩家交互指令（锦囊提示 / 掀牌 / 暗扣 / 双击一键成组）
  // =========================================================================
  function handlePlayerHint() {
    LSHP.sfx.playClick();
    const hand = G.seats[0].hand;
    G.selectedUids.clear();

    if (G.phase === 'BURY') {
      LSHP.pickLowestDiscard(hand, 3).forEach(c => G.selectedUids.add(c.uid));
      showToast('已智能勾选 3 张低分散牌，点【确认埋底】即可开掀');
      return;
    }
    if (G.phase !== 'TRICK_PLAY' || G.turnSeat !== 0) return;

    if (G.actedCount === 0) {
      const moves = LSHP.findValidMoves(hand, null);
      const multi = moves.filter(m => m.pat.count >= 2);
      const best = multi.length > 0 ? multi[0] : moves[0];
      if (best) {
        best.cards.forEach(c => G.selectedUids.add(c.uid));
        showToast(`锦囊荐牌：推荐领出 ${best.pat.label}`);
      }
    } else {
      const beats = LSHP.findValidMoves(hand, G.currentBest.pat);
      if (beats.length > 0) {
        const pick = beats[beats.length - 1];
        pick.cards.forEach(c => G.selectedUids.add(c.uid));
        showToast(`锦囊荐牌：出 ${pick.pat.label} 可直接掀牌吃墩！`);
      } else {
        const disc = LSHP.pickLowestDiscard(hand, G.currentBest.pat.count);
        disc.forEach(c => G.selectedUids.add(c.uid));
        showToast(`无更大同型牌，已选 ${disc.length} 张废牌，请点【暗扣】`);
      }
    }
  }

  function handlePlayerXianPai() {
    if (G.phase !== 'TRICK_PLAY' || G.turnSeat !== 0) return;
    const hand = G.seats[0].hand;
    const chosen = hand.filter(c => G.selectedUids.has(c.uid));
    const pat = LSHP.evaluatePattern(chosen);
    if (!pat) {
      showToast('所选牌不成合法牌型（支持：单张/对子/喜对/牛虎/摆阵/三伏/量子）');
      return;
    }
    let specialCounter = null;
    if (G.actedCount > 0) {
      if (pat.count !== G.currentBest.pat.count) {
        showToast(`本墩须跟出 ${G.currentBest.pat.count} 张牌！`);
        return;
      }
      const res = LSHP.canBeat(pat, G.currentBest.pat);
      if (!res.beats) {
        showToast(`牌力不足以压制【${G.currentBest.pat.label}】，请换大牌或点【暗扣】`);
        return;
      }
      specialCounter = res.specialCounter;
    }
    G.selectedUids.clear();
    executePlay(0, chosen, false, pat, specialCounter);
  }

  function handlePlayerAnKou() {
    if (G.phase !== 'TRICK_PLAY' || G.turnSeat !== 0) return;
    if (G.actedCount === 0) {
      showToast('你是本墩首家领牌，必须亮牌领出，不可暗扣！');
      return;
    }
    const req = G.currentBest.pat.count;
    const hand = G.seats[0].hand;
    const chosen = hand.filter(c => G.selectedUids.has(c.uid));
    if (chosen.length === 0) {
      LSHP.pickLowestDiscard(hand, req).forEach(c => G.selectedUids.add(c.uid));
      showToast(`已为你勾选 ${req} 张小牌，再点一次【暗扣】即可垫牌`);
      LSHP.sfx.playClick();
      return;
    }
    if (chosen.length !== req) {
      showToast(`本墩需准确选满 ${req} 张牌进行暗扣垫牌！`);
      return;
    }
    G.selectedUids.clear();
    executePlay(0, chosen, true, null);
  }

  function selectComboCards(cards) {
    if (!cards || cards.length === 0) return;
    LSHP.sfx.playClick();
    G.selectedUids.clear();
    cards.forEach(c => G.selectedUids.add(c.uid));
    const pat = LSHP.evaluatePattern(cards);
    if (pat) {
      showToast(`一键选组：${pat.label}`, 85);
      const firstVis = G.handVisuals[cards[0].uid];
      if (firstVis) spawnPetals(firstVis.x + 22, firstVis.y + 18, 10);
    }
  }

  function updateEngine(dtMs) {
    // 浮尘烛火
    G.embers.forEach(em => {
      em.x += em.vx;
      em.y += em.vy;
      if (em.y < -10) { em.y = H + 10; em.x = Math.random() * W; }
      if (em.x < -10) em.x = W + 10;
      if (em.x > W + 10) em.x = -10;
    });

    // 粒子
    for (let i = G.particles.length - 1; i >= 0; i--) {
      const p = G.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.13;
      p.rot += p.vrot;
      p.life -= p.decay;
      if (p.life <= 0) G.particles.splice(i, 1);
    }

    // 冲击波
    for (let i = G.shockwaves.length - 1; i >= 0; i--) {
      const sw = G.shockwaves[i];
      sw.r += (sw.maxR - sw.r) * 0.16;
      sw.life -= 0.042;
      if (sw.life <= 0) G.shockwaves.splice(i, 1);
    }

    // 飞行卡牌
    for (let i = G.flights.length - 1; i >= 0; i--) {
      const f = G.flights[i];
      if (f.delay > 0) {
        f.delay -= dtMs;
        continue;
      }
      f.t += dtMs / f.dur;
      if (f.t >= 1) {
        if (f.onDone) f.onDone();
        G.flights.splice(i, 1);
      }
    }

    // 3D 翻底牌动画
    for (let i = 0; i < 3; i++) {
      if (G.bottomFlips[i] < 1) {
        G.bottomFlips[i] = Math.min(1, G.bottomFlips[i] + dtMs / 340);
      }
    }

    // 卷轴展开
    if (G.screen === 'SETTLE' && G.scrollUnfurl < 1) {
      G.scrollUnfurl = Math.min(1, G.scrollUnfurl + dtMs / 460);
    }

    // 气泡与飘字
    G.seats.forEach(s => { if (s.bubbleT > 0) s.bubbleT--; });
    for (let i = G.floatingTexts.length - 1; i >= 0; i--) {
      const ft = G.floatingTexts[i];
      ft.y -= 0.95;
      ft.life -= 0.017;
      if (ft.life <= 0) G.floatingTexts.splice(i, 1);
    }

    // 暴击猛虎层
    if (G.tigerVfx.active) {
      G.tigerVfx.t += dtMs / 1380;
      if (G.tigerVfx.t >= 1) G.tigerVfx.active = false;
    }

    // 震屏衰减
    if (G.shake > 0.25) G.shake *= 0.85;
    else G.shake = 0;

    if (G.toast.timer > 0) G.toast.timer--;
  }

  LSHP.G = G;
  LSHP.stats = stats;
  LSHP.saveStats = saveStats;
  LSHP.reloadStats = reloadStats;
  LSHP.syncPlayerHero = syncPlayerHero;
  LSHP.showToast = showToast;
  LSHP.triggerTigerVfx = triggerTigerVfx;
  LSHP.startNewMatch = startNewMatch;
  LSHP.handlePeekBottom = handlePeekBottom;
  LSHP.handleBidDecision = handleBidDecision;
  LSHP.confirmPlayerBury = confirmPlayerBury;
  LSHP.handlePlayerHint = handlePlayerHint;
  LSHP.handlePlayerXianPai = handlePlayerXianPai;
  LSHP.handlePlayerAnKou = handlePlayerAnKou;
  LSHP.selectComboCards = selectComboCards;
  LSHP.updateEngine = updateEngine;
  LSHP.getSeatSlotCenter = getSeatSlotCenter;

  // OhMyGame Studio game_use 确定性试玩桥接 (__OHMYGAME_PLAYTEST__)
  _rootEngine.__OHMYGAME_PLAYTEST__ = {
    setSeed(seed) {
      if (typeof LSHP.setDeckSeed === 'function') LSHP.setDeckSeed(seed);
    },
    reset() {
      G.modal = null;
      startNewMatch();
    },
    step(ms = 16) {
      updateEngine(Number(ms) || 16);
    },
    snapshot() {
      return {
        screen: G.screen,
        phase: G.phase,
        modal: G.modal,
        deckTotal: G.deckTotal,
        trickNum: G.trickNum,
        wonTricksTotal: G.wonTricksTotal,
        dealerSeat: G.dealerSeat,
        turnSeat: G.turnSeat,
        bottomMult: G.bottomMult,
        seats: G.seats.map(s => ({
          idx: s.idx,
          name: s.name,
          handCount: s.hand.length,
          tricks: s.tricks
        })),
        settlement: G.settlement ? {
          isKouDi: G.settlement.isKouDi,
          playerTitle: G.settlement.playerTitle,
          playerWon: G.settlement.playerWon
        } : null
      };
    }
  };
})(_rootEngine.LSHP);
