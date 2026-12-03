# 《梁山花牌局 / Liangshan Huahuapai》海内外全社交平台一键推广文案与配图手册 (`v1.3.0`)

> 在线试玩入口（0 安装、手机/电脑浏览器即开即玩）：
> - **GitHub Pages（直链极速版）**：https://pan-yee.github.io/ai-game-couhuahua/
> - **Netlify 镜像**：https://couhuahua-panyee.netlify.app/
> - **Cloudflare Pages 全球边缘加速**：https://ai-game-couhuahua.pages.dev/
> - **全平台发行包 & 预告片 / 实机视频下载**：https://github.com/pan-yee/ai-game-couhuahua/releases/tag/v1.3.0

---

## 一、配图与视频素材推荐顺序 (`release/promo/`)

- **竖屏短视频渠道（抖音 / 微信视频号 / 小红书视频 / YouTube Shorts）**：
  1. 电影级开场钩子：`release/promo/trailer.mp4`（12 秒 9:16，Gemini Omni 1.2 Flash 生成：武松摔牌 + 金焰猛虎跃出）
  2. 真机实录详解：`release/promo/gameplay_demo.mp4`（23.4 秒 9:16，OhMyGame 实机带 Lyria 3.5 古乐与好汉配音）
- **图文轮播渠道（小红书 / X / Bluesky / TapTap / 微博 / V2EX）**：
  1. `release/promo/xhs-cover.jpg`（3:4 竖版封面）或 `og-cover.jpg`（1200×630 横版封面）
  2. `release/promo/screenshots/01-lobby.png`（宋江/武松烛火茶馆大厅）
  3. `release/promo/screenshots/02-codex-48cards.png`（48 张明代水浒木刻牌谱）
  4. `release/promo/screenshots/03-bid-peek.png`（天眼窥底与叫掀坐庄）
  5. `release/promo/screenshots/04-tiger-crit.png`（水墨金虎暴击「掀牌吃墩」）
  6. `release/promo/screenshots/05-scroll-settlement.png`（锦缎古卷轴「绝杀抠底 / 稳守底牌」结算）

---

## 二、海外社交平台一键复制文案

### 1. X (Twitter) — 2 条连发 Thread（严格 ≤280 字符/条）

**Tweet 1（配 `trailer.mp4` 或 4 张实机图）：**
```text
I turned a centuries-old 48-card Shaanxi Chinese folk domino-card game into a zero-install HTML5 Canvas game! 🎴🐯

Ming-dynasty Water Margin woodblock art, 3-player trick-taking, hidden-bottom steals, guzheng music & voiceovers—playable right in your browser:
👉 https://pan-yee.github.io/ai-game-couhuahua/

#indiegame #gamedev #webgame #cardgame #folkart
```

**Tweet 2（回复 Tweet 1，配 `02-codex-48cards.png` + `05-scroll-settlement.png`）：**
```text
No poker clichés—authentic 48-card deck math (4 rare pairs + 10 sets of 4), classic counters like "Formation beats Donkey Triple", plus dual-personality AI rivals (Lu Zhishen & Hua Rong) and a full illustrated card codex.

Zero login, zero download. Would love your feedback! 👇
```

---

### 2. Reddit (`r/WebGames` / `r/indiegames` / `r/tabletop`)

- **`r/WebGames` Link Post**：
  - **URL**: `https://pan-yee.github.io/ai-game-couhuahua/`（待 itch.io 页面上线后优先换为 `https://pan-yee.itch.io/liangshan-huahuapai`）
  - **Title**: `Liangshan Huahuapai – Traditional 48-card Shaanxi Chinese woodblock domino-card game (zero install, mobile & desktop)`
  - **First Comment (Dev Note)**：
```text
Hi r/WebGames! I built Liangshan Huahuapai using vanilla JS + HTML5 2D Canvas (no heavy engine runtime, ~3.2 MB total including custom guzheng music and martial-arts voiceovers).

It adapts a traditional 48-card narrow paper domino-card game from Shaanxi, China ("Huahuapai") with Ming-dynasty Water Margin woodblock hero illustrations:
- **Authentic 48-card deck**: 4 rare 2-copy power cards + 10 standard 4-copy cards, dealt 15×3 + 3 hidden bottom cards.
- **Peek, Bid & Bury**: Peek at 1 hidden bottom card before bidding to become dealer, reveal the 3 bottom cards, and bury 3 discards from your 18-card hand.
- **Classic Trick-Taking & Counters**: Singles, pairs, Joy Pair (Tian + Red 8), Ox & Tiger duo, Triples, Quads, and the folk counter "Baidzhen Formation" that specifically beats a Donkey Triple.
- **Final-Trick Bottom Steal**: Winning the last trick against the dealer steals the 3 buried cards at 2x–3x multiplier.

Pure single-player offline strategy against two distinct AI personalities, zero gambling/chips/login. Happy to hear feedback on pacing and UI!
```

---

### 3. Bluesky (`bsky.app`，严格 ≤300 字符)
```text
Just released Liangshan Huahuapai v1.3.0 — a traditional 48-card Shaanxi Chinese woodblock card game playable right in your browser (zero install)! 🎴🐯

• Ming Water Margin woodblock art
• 15-trick tactical play + final-trick bottom steals
• Guzheng BGM & hero voiceovers

Play free: https://pan-yee.github.io/ai-game-couhuahua/
#indiedev #gamedev #webgame #cardgame
```

---

### 4. Hacker News (`news.ycombinator.com/submit` — Show HN)
- **Title**: `Show HN: Liangshan Huahuapai – A zero-dependency HTML5 Canvas 48-card Shaanxi folk card game`
- **URL**: `https://pan-yee.github.io/ai-game-couhuahua/`
- **First Comment**：
```text
Hi HN! I built a single-player HTML5 2D Canvas implementation of Huahuapai, a traditional 48-card narrow paper domino-card game from Shaanxi, China, styled after Ming-dynasty Water Margin woodblock prints.

Technical notes:
- Vanilla JS + high-DPI Canvas 2D card baker (dynamically composites 14 rectified woodblock portraits, domino pip patterns, and Xuan-paper textures at 1:3.11 traditional card ratio).
- Shared core engine builds directly to Web H5 and WeChat/Douyin/Xiaohongshu Mini-Games (all strictly under the 4 MB package limit, including 45s looping guzheng music and 6 voiceovers).
- Deterministic PRNG deck seeding bridge for reproducible trick-taking regression tests.

No tracking, no login, pure offline strategy. Curious to hear what HN thinks of traditional non-Western trick-taking card games!
```

---

## 三、国内社交平台一键复制文案（100% 绿色民俗益智合规）

### 1. 小红书（标题 ≤20 字，5 图轮播或配 `gameplay_demo.mp4`）
- **标题**：`把陕西48张传统花花牌做成了水浒木刻手游🎴`
- **正文**：
```text
从小看家里长辈在茶馆里打的陕西传统48张窄长条「花花牌（掀花花）」，终于自己用 HTML5 Canvas 做成了明代水浒木刻版画风格的单机小游戏《梁山花牌局》🎴✨

完全还原老规矩：
📜 严格 15×3+3 = 48 张真牌：天牌宋江、红八卢俊义、卧牛吴用、猛虎武松，还有梅十长三板凳！
🐯 传统克制拉满：喜对至尊、牛虎双煞、正宗摆阵专克毛驴三伏、末墩绝杀抠底翻盘！
🎵 刚刚把茶馆古筝古乐和 6 段梁山好汉配音全接上了，大牌甩出去金焰猛虎跃出牌桌超解压～

纯单机绿色民俗切磋，自带 48 张真牌谱图鉴和一键锦囊提示，新手也能 1 分钟上手！
陕西、甘肃、宁夏的老乡有没有认出这副老花牌的？评论区举个手👇

#独立游戏开发 #传统文化 #陕西花花牌 #水浒传 #国风游戏 #单机卡牌 #木刻版画 #梁山花牌局
```

---

### 2. TapTap 社区展示帖（纯站内合规，不附站外链接与导流词）
- **标题**：`【独立自研】水浒木刻风陕西48张传统花牌《梁山花牌局》实机展示求建议`
- **正文**：
```text
大家好！作为一名传统纸牌爱好者，最近用业余时间独立开发了一款国风单机卡牌小游戏《梁山花牌局》，希望能把关中与西北民间流传的 48 张窄长条花花牌（掀花花）用明代水浒绣像木刻的美术风格带给更多朋友。

目前已打磨完成的核心体验：
1. 严格 48 张真牌库（4 种双张稀缺强牌 + 10 种四张常驻牌），完整走完天眼窥底 → 叫掀坐庄 → 18 选 3 埋底 → 十五墩掀牌/暗扣 → 末墩绝杀抠底与「够(5墩)/刺(8墩)」古卷轴结算；
2. 保留正宗民间克制（梅十+长三+板凳「正宗摆阵」专克毛驴三伏、喜对至尊、牛虎双煞、四张量子），大牌触发雕金流光牌匾与水墨金虎特效；
3. 接入茶馆古筝五声配乐与 6 段好汉语音，并内置 48 张高清牌谱赏析、一键组合角标和锦囊提示，降低新手入门门槛。

欢迎大家在评论区提规则细节、AI 节奏或美术手感建议，后续会持续打磨优化！
```

---

### 3. V2EX (`/go/share` 分享创造)
- **标题**：`独立用原生 Canvas 2D 做了一款明代水浒木刻风的陕西 48 张传统花花牌《梁山花牌局》`
- **正文**：
```text
业余时间用纯原生 JS + HTML5 Canvas 2D 做了一款民俗单机纸牌游戏《梁山花牌局》，还原陕西传统的 48 张窄长条花花牌（三人十五张留三底、掀牌压制/暗扣垫牌、摆阵克毛驴、末墩抠底），目前刚发布 v1.3.0，欢迎各位大佬试玩拍砖：

在线即玩（手机/电脑浏览器免登录）：
- GitHub Pages：https://pan-yee.github.io/ai-game-couhuahua/
- Cloudflare Pages：https://ai-game-couhuahua.pages.dev/
- 开源与多端发布包：https://github.com/pan-yee/ai-game-couhuahua

技术实现上比较有意思的几点：
1. 1:3.11 窄长条纸骨牌采用老宣纸纹理 + 点阵 + 明代水浒木刻人物在离屏高 DPI Canvas 实时烘焙，兼顾清晰度与 3.18 MB 全端体积预算；
2. 一套零依赖核心同时打包 Web H5、TapTap、itch.io 与微信/抖音/小红书小游戏（主包均 < 4 MB），支持古筝循环 BGM + 6 段好汉配音的播报自动闪避（Ducking）；
3. 支持双击手牌/点角标一键选组、横向划选、上滑快捷掀牌，电脑端也支持 Space/Enter 掀牌、H 锦囊、K 暗扣。

欢迎对牌型规则、AI 难度或 Canvas 细节提建议！
```

---

### 4. 抖音 / 微信视频号 / B站短视频（12s–23s 爆款脚本）
- **版本 A（电影级引流，直接发 `release/promo/trailer.mp4`）**：
  - 标题：`当明代水浒木刻画动起来，武松一牌掀出金焰猛虎！#陕西花花牌 #国风游戏 #独立游戏`
- **版本 B（真机实录教程，直接发 `release/promo/gameplay_demo.mp4`）**：
  - `0~5s`（老乡钩子）：「陕西老乡进来认牌！48 张窄长条花花牌，开局天眼偷看一张底牌直接叫掀坐庄！」
  - `5~12s`（高能爽点）：「一手卧牛配猛虎，牛虎双煞直接掀翻茶馆，金虎啸林收两墩！」
  - `12~23s`（牌局反转）：「红头三伏撞上花荣反压，天牌对子一招反掀吃墩！纯单机绿色切磋，主页链接点开就能玩～」
