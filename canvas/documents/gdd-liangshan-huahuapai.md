# 《梁山花牌局 · 陕西四十八张传统花花牌》游戏设计文档 (GDD)

## 1. 核心定位与美学方向
- **题材与玩法**：中国陕西民间传统纸牌「四十八张花花牌」（三人十五张留三底，吃墩叫掀、暗扣垫牌、末墩绝杀抠底），融合《水浒传》明代古籍木刻版画人物谱。
- **美术视觉**：竖屏 9:16（逻辑基准 `450×800`，高 DPI `devicePixelRatio` 动态烘焙）暗木茶馆光影 + 宣纸泛黄质感 + 朱砂描金印章 + 明代水浒木刻英雄牌面（1:3.11 传统窄长条花牌比例）。
- **合规红线**：纯绿色传统文化切磋棋牌，全程严禁赌博/筹码/元宝文案与图标，统一采用「荣誉竹筹」「忠义星章」「够(5墩) / 刺(8墩)」荣誉评级。

## 2. 严格 48 张真牌库与核心规则 (`src/cards.js`, `src/rules.js`)
- **总张数恒等式**：`4 种双张稀缺牌 × 2 + 10 种四张常驻牌 × 4 = 48 张`；开局三人各发 `15` 张，中央留 `3` 张暗底（`15 × 3 + 3 = 48`）。
  - **双张稀缺强牌（各 2 张）**：天牌（宋江·100）、红八（卢俊义·95）、卧牛（吴用·90）、猛虎（武松·88）。
  - **四张常驻点牌（各 4 张）**：人牌（花荣）、和牌（燕青）、梅十（林冲）、长三（鲁智深）、板凳（公孙胜）、斧头（杨志）、红头（柴进）、高脚七（石秀）、铜锤六（秦明）、毛驴（时迁）。
- **核心牌型与陕西特色克制**：
  - `四张量子`（4 张同牌） > `三伏`（3 张同牌）
  - **正宗摆阵克毛驴**：`梅十 + 长三 + 板凳`（`BAIZHEN`）可强克 `毛驴三伏`！
  - `喜对至尊`（天牌 + 红八） > `牛虎双煞`（卧牛 + 猛虎） > 普通双牌对子 > 单张比拼。
- **五阶段流畅闭环 (`src/engine.js`)**：
  1. `DEAL` 洗发牌动画（48 张分 3×15 + 3 暗底）
  2. `BID` 天眼窥底（可偷看 1 张暗底） + 叫掀坐庄 / 不掀让庄
  3. `REVEAL_BOTTOM` 三张底牌 3D 翻牌亮底示众 → `BURY` 庄家 18 选 3 埋底（支持一键智能选废牌）
  4. `TRICK_PLAY` 十五墩同步掀牌压制 / 暗扣垫牌（双击手牌/点击角标一键选组、上滑快捷掀牌、锦囊提示、双性格水浒 AI：鲁智深刚猛 / 花荣精准）
  5. `SETTLE` 末墩绝杀抠底（闲家末墩掀牌获胜，按底牌倍率 ×2/×3 狂揽底牌墩）或稳守底牌，锦缎古风卷轴展开结算。

## 3. 生产资产清单与玩法映射

### 3.1 视觉美术资产 (`assets/extracted/`)
- **场景与牌桌材质**：`lobby_bg.jpg`（大厅宋江/武松烛火茶馆主视觉）、`wood_grain.jpg`（紫檀木纹牌桌框）、`slate_patch.jpg`（青石茶桌心）、`xuan_paper.jpg`（老宣纸卡面纹理）。
- **牌背与牌面木刻插画**：`card_back_lacquer.png`（暗漆菱纹牌背）、`seal_red_peony.png`（朱砂牡丹花印）、14 幅 `woodcut_<cardId>.png` 明代水浒木刻牌面（通过 `src/assets.js` 高精实时烘焙成 1:3.11 纸骨牌）。
- **特效与 UI 组件**：`tiger_spirit.png`（水墨金焰猛虎暴击立绘）、`banner_xianpai.png`（掀牌吃墩流苏金匾）、`btn_ankou.png` / `btn_xianpai.png` / `btn_again.png`（核心操作原画按钮）、`scroll_top.png` / `scroll_bottom.png` / `scroll_brocade_l.png` / `scroll_brocade_r.png`（结算古卷轴）、`medal_1..3.png`（金银铜月桂奖章）、`avatar_{songjiang,wusong,luzhishen,huarong}.png`（四位好汉圆像）。

### 3.2 Google AI Studio 多轨国风音频资产 (`assets/audio/` + `src/audio.js`)
- **Lyria 3.5 古风循环 BGM**：`bgm_teahouse.mp3`（由 `lyria-3.5` 原生创作的 45s 无缝循环茶馆古筝、琵琶、竹笛与木鱼配乐，另于 `release/promo/bgm_teahouse_lyria35_full.mp3` 存档 176s 完整母带；支持播报结束自动回升 Ducking 与切后台自动暂停）。
- **Gemini 3.8 Flash TTS 6 段水浒好汉中文语音**：
  - `vo_jiaoxian.mp3` (`Fenrir`) — 叫掀坐庄亮底触发
  - `vo_xianpai.mp3` (`Fenrir`) — 大牌掀牌吃墩暴击触发
  - `vo_baizhen.mp3` (`Orus`) — 梅十长三板凳「正宗摆阵克毛驴」触发
  - `vo_niuhu.mp3` (`Fenrir`) — 卧牛猛虎双煞齐出触发
  - `vo_koudi.mp3` (`Orus`) — 末墩奇袭「绝杀抠底」结算触发
  - `vo_shoudi.mp3` (`Charon`) — 庄家「稳守底牌」胜局结算触发
- **Web Audio 实时拟音**：骨牌脆击紫檀木案声、翻牌拂风、战鼓虎啸、胜局锣鼓。

### 3.3 宣传物料与 9 平台发行架构 (`release/promo/`, `platform/`, `scripts/build-platform.js`)
- **Gemini Omni 1.2 Flash 竖屏 9:16 电影级预告片**：`release/promo/trailer.mp4`（720×1280 24fps 12秒，武松举牌猛摔、墨浪与金焰猛虎跃出牌面、水墨祥云牌匾收尾，带原生音效），供抖音、微信视频号、小红书、TapTap 与 itch.io 投放。
- **商店封面套装**：`og-cover.jpg`（1200×630）、`release/promo/itch-cover.jpg`、`release/promo/xhs-cover.jpg`、`release/promo/icon-512.png` 及 5 张实机高清截图。
- **全平台统一构建**：一套 `src/` 核心无缝输出 GitHub Pages、Netlify、Cloudflare Pages、TapTap H5、itch.io/Web H5 及微信/抖音/小红书小游戏（主包均严格 `< 4.00 MB`）。
