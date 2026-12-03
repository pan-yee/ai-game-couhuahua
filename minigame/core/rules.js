// =========================================================================
// 陕西四十八张花花牌 · 牌型识别、克制结算、手牌角标与双人格 AI 决策引擎
// =========================================================================
const _rootRules = typeof globalThis !== 'undefined' ? globalThis : (typeof GameGlobal !== 'undefined' ? GameGlobal : window);
_rootRules.LSHP = _rootRules.LSHP || {};

(function (LSHP) {
  'use strict';

  /**
   * 评估选中牌是否构成合法牌型
   * 支持：单张 / 双牌对子 / 喜对至尊(天+红八) / 牛虎双煞(卧牛+猛虎) / 正宗摆阵(梅十+长三+板凳) / 三伏(3同) / 量子(4同)
   */
  function evaluatePattern(cards) {
    if (!cards || cards.length === 0) return null;
    const n = cards.length;
    const sorted = [...cards].sort((a, b) => b.rank - a.rank);
    const ids = sorted.map(c => c.id);
    const idSet = new Set(ids);

    if (n === 1) {
      const c = sorted[0];
      const vfx = c.rank >= 88;
      return {
        valid: true, count: 1, type: 'SINGLE',
        cardId: c.id,
        label: `单出【${c.name}】`,
        shortLabel: c.name,
        power: c.rank,
        vfx,
        tiger: c.id === 'menghu' || c.id === 'woniu'
      };
    }

    if (n === 2) {
      if (idSet.has('tian') && idSet.has('hongba')) {
        return {
          valid: true, count: 2, type: 'XIDUI',
          label: '喜对至尊【天牌+红八】',
          shortLabel: '喜对至尊',
          power: 320,
          vfx: true,
          tiger: true
        };
      }
      if (idSet.has('woniu') && idSet.has('menghu')) {
        return {
          valid: true, count: 2, type: 'NIUHU',
          label: '牛虎双煞【卧牛+猛虎】',
          shortLabel: '牛虎双煞',
          power: 308,
          vfx: true,
          tiger: true
        };
      }
      if (ids[0] === ids[1]) {
        return {
          valid: true, count: 2, type: 'PAIR',
          cardId: ids[0],
          label: `双牌对子【${sorted[0].name}】`,
          shortLabel: `${sorted[0].name}对`,
          power: 200 + sorted[0].rank,
          vfx: sorted[0].rank >= 82,
          tiger: ids[0] === 'menghu' || ids[0] === 'woniu'
        };
      }
      return null;
    }

    if (n === 3) {
      if (idSet.size === 1) {
        return {
          valid: true, count: 3, type: 'SANFU',
          cardId: ids[0],
          label: `三伏炸牌【${sorted[0].name}×3】`,
          shortLabel: `三伏·${sorted[0].name}`,
          power: 420 + sorted[0].rank,
          vfx: true,
          tiger: true
        };
      }
      if (idSet.has('meishi') && idSet.has('changsan') && idSet.has('bandeng')) {
        return {
          valid: true, count: 3, type: 'BAIZHEN',
          label: '正宗摆阵【梅十·长三·板凳】',
          shortLabel: '正宗摆阵',
          power: 405,
          vfx: true,
          tiger: true
        };
      }
      return null;
    }

    if (n === 4) {
      if (idSet.size === 1) {
        return {
          valid: true, count: 4, type: 'LIANGZI',
          cardId: ids[0],
          label: `四张量子【${sorted[0].name}×4】`,
          shortLabel: `量子·${sorted[0].name}`,
          power: 700 + sorted[0].rank,
          vfx: true,
          tiger: true
        };
      }
      return null;
    }

    return null;
  }

  /**
   * 判定 candidatePat 是否可以掀压 targetPat
   * 特殊陕西传统克制：正宗摆阵 专克 毛驴三伏（即使毛驴三伏名义牌力 445 > 405，摆专吃驴！）
   */
  function canBeat(candidatePat, targetPat) {
    if (!candidatePat || !targetPat) return { beats: false, specialCounter: null };
    if (candidatePat.count !== targetPat.count) return { beats: false, specialCounter: null };

    // 传统花花牌灵魂规则：摆专吃驴！
    if (candidatePat.type === 'BAIZHEN' && targetPat.type === 'SANFU' && targetPat.cardId === 'maolv') {
      return { beats: true, specialCounter: '摆阵克毛驴' };
    }
    if (candidatePat.power > targetPat.power) {
      // 猛虎单/双压制非至尊牌也给专属风味标签
      let counter = null;
      if (candidatePat.type === 'NIUHU') counter = '牛虎双煞';
      else if (candidatePat.type === 'XIDUI') counter = '喜对至尊';
      else if (candidatePat.type === 'LIANGZI') counter = '量子碾压';
      else if (candidatePat.type === 'SANFU') counter = '三伏破阵';
      else if (candidatePat.type === 'BAIZHEN') counter = '摆阵压境';
      return { beats: true, specialCounter: counter };
    }
    return { beats: false, specialCounter: null };
  }

  /**
   * 枚举某手牌中的所有合法出牌（若 targetPattern 存在，则只返回能压制它的组合）
   */
  function findValidMoves(hand, targetPattern) {
    const byId = {};
    for (const c of hand) {
      (byId[c.id] = byId[c.id] || []).push(c);
    }
    const moves = [];

    const tryPush = (arr) => {
      const pat = evaluatePattern(arr);
      if (!pat) return;
      if (!targetPattern) {
        moves.push({ cards: arr, pat, specialCounter: null });
      } else {
        const res = canBeat(pat, targetPattern);
        if (res.beats) {
          moves.push({ cards: arr, pat, specialCounter: res.specialCounter });
        }
      }
    };

    if (!targetPattern || targetPattern.count === 1) {
      Object.values(byId).forEach(g => tryPush([g[0]]));
    }
    if (!targetPattern || targetPattern.count === 2) {
      if (byId.tian && byId.hongba) tryPush([byId.tian[0], byId.hongba[0]]);
      if (byId.woniu && byId.menghu) tryPush([byId.woniu[0], byId.menghu[0]]);
      Object.values(byId).forEach(g => { if (g.length >= 2) tryPush(g.slice(0, 2)); });
    }
    if (!targetPattern || targetPattern.count === 3) {
      Object.values(byId).forEach(g => { if (g.length >= 3) tryPush(g.slice(0, 3)); });
      if (byId.meishi && byId.changsan && byId.bandeng) {
        tryPush([byId.meishi[0], byId.changsan[0], byId.bandeng[0]]);
      }
    }
    if (!targetPattern || targetPattern.count === 4) {
      Object.values(byId).forEach(g => { if (g.length >= 4) tryPush(g.slice(0, 4)); });
    }

    moves.sort((a, b) => b.pat.power - a.pat.power);
    return moves;
  }

  /**
   * 智能挑选 count 张价值最低的废牌（用于庄家埋3底或闲家暗扣垫牌）
   */
  function pickLowestDiscard(hand, count) {
    const freq = {};
    hand.forEach(c => { freq[c.id] = (freq[c.id] || 0) + 1; });
    const scored = hand.map(c => {
      let keepScore = c.rank;
      if (freq[c.id] === 4) keepScore += 180;
      else if (freq[c.id] === 3) keepScore += 125;
      else if (freq[c.id] === 2) keepScore += 42;
      if ((c.id === 'tian' && freq.hongba) || (c.id === 'hongba' && freq.tian)) keepScore += 105;
      if ((c.id === 'woniu' && freq.menghu) || (c.id === 'menghu' && freq.woniu)) keepScore += 92;
      if (['meishi', 'changsan', 'bandeng'].includes(c.id) && freq.meishi && freq.changsan && freq.bandeng) {
        keepScore += 72;
      }
      // 保留红花底牌/稀缺牌
      if (c.count === 2) keepScore += 28;
      return { card: c, keepScore };
    });
    scored.sort((a, b) => a.keepScore - b.keepScore);
    return scored.slice(0, count).map(s => s.card);
  }

  /**
   * 计算手牌组合角标与一键成组映射（点击角标或双击手牌可瞬间整组选中！）
   */
  function computeHandCombos(hand) {
    const badges = {};
    const comboGroups = {}; // uid -> card[] (双击一键全选所属最强组合)
    const byId = {};
    hand.forEach(c => { (byId[c.id] = byId[c.id] || []).push(c); });

    // 先标同牌：量子 > 三伏 > 对子
    Object.values(byId).forEach(g => {
      if (g.length === 4) {
        badges[g[0].uid] = { text: '量子×4', col: '#b81f16', cards: g.slice(0, 4) };
        g.forEach(c => { comboGroups[c.uid] = g.slice(0, 4); });
      } else if (g.length === 3) {
        badges[g[0].uid] = { text: '三伏×3', col: '#b84b14', cards: g.slice(0, 3) };
        g.forEach(c => { comboGroups[c.uid] = g.slice(0, 3); });
      } else if (g.length === 2) {
        badges[g[0].uid] = { text: '对子', col: '#634121', cards: g.slice(0, 2) };
        g.forEach(c => { comboGroups[c.uid] = g.slice(0, 2); });
      }
    });

    // 喜对至尊
    if (byId.tian && byId.hongba) {
      const grp = [byId.tian[0], byId.hongba[0]];
      badges[byId.tian[0].uid] = { text: '喜对', col: '#c82419', cards: grp };
      grp.forEach(c => { if (!comboGroups[c.uid] || comboGroups[c.uid].length <= 2) comboGroups[c.uid] = grp; });
    }
    // 牛虎双煞
    if (byId.woniu && byId.menghu) {
      const grp = [byId.woniu[0], byId.menghu[0]];
      badges[byId.woniu[0].uid] = { text: '牛虎', col: '#ad3e12', cards: grp };
      grp.forEach(c => { if (!comboGroups[c.uid] || comboGroups[c.uid].length <= 2) comboGroups[c.uid] = grp; });
    }
    // 正宗摆阵
    if (byId.meishi && byId.changsan && byId.bandeng) {
      const grp = [byId.meishi[0], byId.changsan[0], byId.bandeng[0]];
      if (!badges[byId.meishi[0].uid]) {
        badges[byId.meishi[0].uid] = { text: '摆阵', col: '#28593d', cards: grp };
      }
      grp.forEach(c => { if (!comboGroups[c.uid] || comboGroups[c.uid].length < 3) comboGroups[c.uid] = grp; });
    }

    return { badges, comboGroups };
  }

  /**
   * 评估手牌综合牌力（用于 AI 抢庄意愿与策略）
   */
  function evaluateHandStrength(hand) {
    let score = hand.reduce((s, c) => s + c.rank, 0);
    const byId = {};
    hand.forEach(c => { (byId[c.id] = byId[c.id] || []).push(c); });
    Object.values(byId).forEach(g => {
      if (g.length === 4) score += 160;
      else if (g.length === 3) score += 90;
      else if (g.length === 2) score += 30;
    });
    if (byId.tian && byId.hongba) score += 110;
    if (byId.woniu && byId.menghu) score += 95;
    if (byId.meishi && byId.changsan && byId.bandeng) score += 70;
    return score;
  }

  /**
   * 双人格 AI 决策：
   * - 鲁智深（seat 2）：豪爽激进，爱先手砸大组合抢节拍，遇能压制多半硬掀
   * - 花荣（seat 1）：精准老练，中盘留顶级单/对抢末墩绝杀抠底，用最小代价精确掀压
   */
  function decideAiMove(seatIdx, hand, currentBest, isDealer) {
    const isLu = seatIdx === 2; // 鲁智深
    const isEndgame = hand.length <= 4;

    if (!currentBest) {
      // 首家领出
      const allMoves = findValidMoves(hand, null);
      if (allMoves.length === 0) return { faceDown: false, cards: [hand[0]], pat: evaluatePattern([hand[0]]) };

      const multiMoves = allMoves.filter(m => m.pat.count >= 2);
      if (isEndgame) {
        // 残局全力保末墩
        return { faceDown: false, cards: allMoves[0].cards, pat: allMoves[0].pat };
      }
      if (isLu) {
        // 鲁智深：优先出多张强组合立威，其次出中高单牌
        if (multiMoves.length > 0) {
          const pick = multiMoves[0];
          return { faceDown: false, cards: pick.cards, pat: pick.pat };
        }
        const pick = allMoves[Math.min(1, allMoves.length - 1)];
        return { faceDown: false, cards: pick.cards, pat: pick.pat };
      } else {
        // 花荣：手牌充裕时优先甩掉中等对子/摆阵，留天牌/喜对到末墩
        const midMulti = multiMoves.filter(m => m.pat.power < 305);
        if (midMulti.length > 0) {
          const pick = midMulti[midMulti.length - 1];
          return { faceDown: false, cards: pick.cards, pat: pick.pat };
        }
        const singles = allMoves.filter(m => m.pat.count === 1);
        const midIdx = Math.floor(singles.length * 0.4);
        const pick = singles[midIdx] || allMoves[0];
        return { faceDown: false, cards: pick.cards, pat: pick.pat };
      }
    } else {
      // 跟牌：检索能掀压的组合
      const reqCount = currentBest.pat.count;
      const beats = findValidMoves(hand, currentBest.pat);
      if (beats.length > 0) {
        if (isEndgame) {
          // 最后一墩全力抢抠底/守底
          return { faceDown: false, cards: beats[0].cards, pat: beats[0].pat, specialCounter: beats[0].specialCounter };
        }
        // 花荣若在早中盘只为了单张小墩需要拆顶级稀缺牌，会偶尔选择保留实力暗扣
        const cheapest = beats[beats.length - 1];
        if (!isLu && !isDealer && reqCount === 1 && cheapest.pat.power >= 94 && hand.length > 9 && currentBest.pat.power < 70) {
          const disc = pickLowestDiscard(hand, reqCount);
          return { faceDown: true, cards: disc, pat: null };
        }
        return {
          faceDown: false,
          cards: cheapest.cards,
          pat: cheapest.pat,
          specialCounter: cheapest.specialCounter
        };
      } else {
        const disc = pickLowestDiscard(hand, reqCount);
        return { faceDown: true, cards: disc, pat: null };
      }
    }
  }

  /**
   * 计算玩家当前手牌中，有哪些牌参与了“可掀压当前牌桌”的合法组合（用于贴心金边微光提示）
   */
  function getPlayableHintUids(hand, currentBest) {
    const uids = new Set();
    if (!currentBest) return uids;
    const beats = findValidMoves(hand, currentBest.pat);
    beats.forEach(m => m.cards.forEach(c => uids.add(c.uid)));
    return uids;
  }

  function sortHand(hand) {
    const freq = {};
    hand.forEach(c => { freq[c.id] = (freq[c.id] || 0) + 1; });
    hand.sort((a, b) => {
      // 量子 / 三伏排最前，其余按牌力从大到小排整齐
      const fa = freq[a.id] >= 3 ? freq[a.id] * 100 : 0;
      const fb = freq[b.id] >= 3 ? freq[b.id] * 100 : 0;
      if (fb !== fa) return fb - fa;
      if (b.rank !== a.rank) return b.rank - a.rank;
      return a.uid.localeCompare(b.uid);
    });
  }

  LSHP.evaluatePattern = evaluatePattern;
  LSHP.canBeat = canBeat;
  LSHP.findValidMoves = findValidMoves;
  LSHP.pickLowestDiscard = pickLowestDiscard;
  LSHP.computeHandCombos = computeHandCombos;
  LSHP.evaluateHandStrength = evaluateHandStrength;
  LSHP.decideAiMove = decideAiMove;
  LSHP.getPlayableHintUids = getPlayableHintUids;
  LSHP.sortHand = sortHand;
})(_rootRules.LSHP);
