// =========================================================================
// 严格 48 张陕西传统花花牌真牌库 (4种双张稀缺强牌=8 + 10种四张常驻牌=40)
// 15 × 3 + 3 底牌 = 48 张
// =========================================================================
const _rootCards = typeof globalThis !== 'undefined' ? globalThis : (typeof GameGlobal !== 'undefined' ? GameGlobal : window);
_rootCards.LSHP = _rootCards.LSHP || {};

(function (LSHP) {
  'use strict';

  const CARD_DEFS = [
    {
      id: 'tian', name: '天牌', hero: '宋江', title: '及时雨',
      count: 2, rank: 100, cat: '喜牌', flower: 'RED', seal: '天罡',
      topPips: [6, 'R'], botPips: [6, 'B'],
      desc: '双六至尊 · 全场最大单牌，配红八成【喜对至尊】'
    },
    {
      id: 'hongba', name: '红八', hero: '卢俊义', title: '玉麒麟',
      count: 2, rank: 94, cat: '喜牌', flower: 'RED', seal: '红八',
      topPips: [4, 'R'], botPips: [4, 'B'],
      desc: '四红四黑 · 稀缺喜牌，配天牌成【喜对至尊】'
    },
    {
      id: 'woniu', name: '卧牛', hero: '李逵', title: '黑旋风',
      count: 2, rank: 90, cat: '牛牌', flower: 'BLACK', seal: '蛮牛',
      topPips: [2, 'R'], botPips: [3, 'B'],
      desc: '二红三黑 · 稀缺神兽，配猛虎成【牛虎双煞】'
    },
    {
      id: 'menghu', name: '猛虎', hero: '武松', title: '行者',
      count: 2, rank: 88, cat: '牛牌', flower: 'RED', seal: '伏虎',
      topPips: [1, 'R'], botPips: [5, 'B'],
      desc: '一红五黑 · 景阳神虎，配卧牛成【牛虎双煞】'
    },
    {
      id: 'renpai', name: '人牌', hero: '花荣', title: '小李广',
      count: 4, rank: 82, cat: '文牌', flower: 'RED', seal: '穿云',
      topPips: [4, 'R'], botPips: [4, 'R'],
      desc: '八红上将 · 四张常驻，凑齐四张成【量子】'
    },
    {
      id: 'hepai', name: '和牌', hero: '燕青', title: '浪子',
      count: 4, rank: 76, cat: '文牌', flower: 'RED', seal: '锦翎',
      topPips: [1, 'R'], botPips: [3, 'B'],
      desc: '一红三黑 · 灵巧文牌，压制中军稳守吃墩'
    },
    {
      id: 'meishi', name: '梅十', hero: '林冲', title: '豹子头',
      count: 4, rank: 72, cat: '摆牌', flower: 'BLACK', seal: '寒梅',
      topPips: [5, 'B'], botPips: [5, 'B'],
      desc: '双五梅花 · 配合长三、板凳成【正宗摆阵】'
    },
    {
      id: 'changsan', name: '长三', hero: '鲁智深', title: '花和尚',
      count: 4, rank: 68, cat: '摆牌', flower: 'BLACK', seal: '禅杖',
      topPips: [3, 'B'], botPips: [3, 'B'],
      desc: '双三禅武 · 配合梅十、板凳成【正宗摆阵】'
    },
    {
      id: 'bandeng', name: '板凳', hero: '公孙胜', title: '入云龙',
      count: 4, rank: 64, cat: '摆牌', flower: 'BLACK', seal: '道玄',
      topPips: [2, 'B'], botPips: [2, 'B'],
      desc: '双二板凳 · 配合梅十、长三成【正宗摆阵】'
    },
    {
      id: 'futou', name: '斧头', hero: '杨志', title: '青面兽',
      count: 4, rank: 58, cat: '武牌', flower: 'BLACK', seal: '金斧',
      topPips: [4, 'B'], botPips: [6, 'B'],
      desc: '四六重斧 · 中坚武牌，适合凑对子或三伏'
    },
    {
      id: 'hongtou', name: '红头', hero: '柴进', title: '小旋风',
      count: 4, rank: 54, cat: '红花', flower: 'RED', seal: '丹书',
      topPips: [4, 'R'], botPips: [6, 'B'],
      desc: '四红六黑 · 红花贵胄，底牌现红花可加倍'
    },
    {
      id: 'gaojiaoqi', name: '高脚七', hero: '石秀', title: '拼命郎',
      count: 4, rank: 48, cat: '武牌', flower: 'RED', seal: '利刃',
      topPips: [1, 'R'], botPips: [6, 'B'],
      desc: '一红六黑 · 步战急先锋，灵活跟牌试探'
    },
    {
      id: 'tongchuiliu', name: '铜锤六', hero: '秦明', title: '霹雳火',
      count: 4, rank: 42, cat: '武牌', flower: 'BLACK', seal: '烈锤',
      topPips: [2, 'B'], botPips: [4, 'B'],
      desc: '二四铜锤 · 稳健过渡牌，可留对或垫牌'
    },
    {
      id: 'maolv', name: '毛驴', hero: '时迁', title: '鼓上蚤',
      count: 4, rank: 25, cat: '兽牌', flower: 'NONE', seal: '草驴',
      topPips: [1, 'R'], botPips: [2, 'B'],
      desc: '一红二黑 · 末位垫牌，遇【正宗摆阵】被死克'
    }
  ];

  const DEF_MAP = Object.fromEntries(CARD_DEFS.map(d => [d.id, d]));

  // 严格运行时校验：恒为 48 张
  const TOTAL_DECK_COUNT = CARD_DEFS.reduce((sum, d) => sum + d.count, 0);
  if (TOTAL_DECK_COUNT !== 48) {
    throw new Error('Deck invariant broken: expected 48 cards, got ' + TOTAL_DECK_COUNT);
  }

  let _fixedSeed = null;
  let _prngState = 0;

  function _nextRandom() {
    if (_fixedSeed === null) return Math.random();
    // Mulberry32 确定性洗牌算法（用于 OhMyGame game_use 固定种子回归测试）
    let t = (_prngState += 0x6D2B79F5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function setDeckSeed(seed) {
    if (seed === null || seed === undefined || Number.isNaN(Number(seed))) {
      _fixedSeed = null;
      _prngState = 0;
    } else {
      _fixedSeed = (Number(seed) >>> 0);
      _prngState = _fixedSeed;
    }
  }

  function createShuffledDeck() {
    if (_fixedSeed !== null) _prngState = _fixedSeed;
    const deck = [];
    let uid = 1;
    for (const def of CARD_DEFS) {
      for (let i = 0; i < def.count; i++) {
        deck.push(Object.assign({}, def, { uid: `${def.id}_${uid++}` }));
      }
    }
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(_nextRandom() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
  }

  LSHP.CARD_DEFS = CARD_DEFS;
  LSHP.DEF_MAP = DEF_MAP;
  LSHP.TOTAL_DECK_COUNT = TOTAL_DECK_COUNT;
  LSHP.setDeckSeed = setDeckSeed;
  LSHP.createShuffledDeck = createShuffledDeck;
})(_rootCards.LSHP);
