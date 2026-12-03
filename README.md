# 梁山花牌局 · 陕西四十八张传统花花牌（国风高精单机版）

融合 **陕西传统 48 张窄长条纸骨牌（掀花花 / 抹花花）** 与 **水浒梁山好汉木刻版画** 的纯前端 HTML5 Canvas 2D 单机棋牌游戏。完整复用并精细拆解了原画视觉素材（国风烛光大厅、鲁智深/花荣/宋江/武松人物圆像、透视矫正的真实老宣纸木刻版画与雕漆菱纹牌背、水墨金虎暴击特效与锦缎卷轴结算榜）。

## 核心玩法与特色

- **严格 `15 × 3 + 3 = 48` 张陕西真牌库**：
  - 4 种稀缺双张强牌（8 张）：`天牌(宋江)`、`红八(卢俊义)`、`卧牛(李逵)`、`猛虎(武松)`
  - 10 种常驻四张点牌（40 张）：`人牌(花荣)`、`和牌(燕青)`、`梅十(林冲)`、`长三(鲁智深)`、`板凳(公孙胜)`、`斧头(杨志)`、`红头(柴进)`、`高脚七(石秀)`、`铜锤六(秦明)`、`毛驴(时迁)`
- **完整五阶段传统局流**：发牌动画 → 天眼窥底与叫掀抢庄 → 亮三底与庄家 18 选 3 埋底 → 十五墩掀牌压制 / 暗扣垫牌 → 末墩「绝杀抠底 / 稳守底牌」与「够(5墩) / 刺(8墩)」结算。
- **正宗传统克制与组合技**：
  - `四张量子`、`三伏炸牌`、`正宗摆阵（梅十·长三·板凳，专克毛驴三伏！）`、`喜对至尊（天牌+红八）`、`牛虎双煞（卧牛+猛虎）`、`双牌对子`与单牌压制。
- **便捷操作与双人格 AI**：
  - 支持点击组合角标或双击手牌一键选整组、横向划选多张、上划快捷掀牌，以及键盘 `Enter/Space` 掀牌、`H` 锦囊、`K` 暗扣。
  - **鲁智深**（豪爽激进）与 **花荣**（沉稳算牌）双人格 AI 同桌切磋。
- **Google AI Studio 原生多轨古乐与好汉配音（v1.2.0 升级）**：
  - **Lyria 3.5 古风茶馆循环配乐**：45 秒无缝循环古筝、琵琶、竹笛原声（另附 176 秒未剪辑原声母带于 Release），支持语音播报自动闪避与切后台自动暂停；
  - **Gemini 3.8 Flash TTS 6 段水浒好汉中文配音**：`Fenrir / Orus / Charon` 三声线演绎叫掀坐庄、掀牌吃墩、正宗摆阵克毛驴、牛虎双煞、绝杀抠底与稳守底牌，支持「设置」中独立开关与试听，全端（Web 与微信/抖音/小红书小游戏）统一兼容。
- **绿色合规奖励体系**：采用「荣誉竹筹 + 忠义星章」本地存档，无筹码与涉赌元素。
- **OhMyGame Studio 资产画布、电影级预告片与真机实录（v1.3.0）**：完整接入 `canvas/` 设计与资产画布（通过 `canvas_check` 校验）与 `window.__OHMYGAME_PLAYTEST__` 固定种子回归桥接；附 **Gemini Omni 1.2 Flash** 12 秒 9:16 电影级预告片 [release/promo/trailer.mp4](release/promo/trailer.mp4) 与 **OhMyGame `game_use`** 23.4 秒真机实录演示视频 [release/promo/gameplay_demo.mp4](release/promo/gameplay_demo.mp4)。

## 在线试玩

- **Game Jolt（海外免软著直玩）**：https://gamejolt.com/games/liangshan-huahuapai/1125204
- **GitHub Pages**：https://pan-yee.github.io/ai-game-couhuahua/
- **Netlify**：https://couhuahua-panyee.netlify.app/
- **Cloudflare Pages**：https://ai-game-couhuahua.pages.dev/
- **TapTap 小游戏**：AppID `1124735`（`智能预审 0 风险` 已提审）
- **全平台 6 端 ZIP 包、原声母带、电影预告片与实机演示下载**：[GitHub Release v1.3.0](https://github.com/pan-yee/ai-game-couhuahua/releases/tag/v1.3.0)

## 全平台构建与测试（参照《喵塔叠叠乐》多平台架构）

- **本地试玩**：`npm start`（访问 `http://127.0.0.1:4173`）或直接双击 `index.html`
- **一键构建全端包体**（微信 `minigame/`、抖音 `douyin-minigame/`、小红书 `dist/xiaohongshu/`、TapTap ZIP、海外 H5 ZIP）：`npm run build:all`
- **自动化验证与 4MB 主包体积校验**：`npm test`
- **完整多平台发布与社媒推广资料**：见 [docs/RELEASE_AND_PROMOTION.md](docs/RELEASE_AND_PROMOTION.md)、[docs/SOCIAL_PROMO_KIT.md](docs/SOCIAL_PROMO_KIT.md)、[docs/TEN_POST_CONTENT_CALENDAR.md](docs/TEN_POST_CONTENT_CALENDAR.md) 与 [CHANGELOG.md](CHANGELOG.md)（商店图标、封面、5 张实机截图与双宣传视频见 `release/promo/`）
