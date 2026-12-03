# 《梁山花牌局 · 陕西四十八张传统花花牌》全平台发布与商店资料手册 (`v1.3.0`)

> 参照《喵塔叠叠乐》多平台发布体系构建，全面接入 OhMyGame Studio 画布、`game_use` 确定性试玩桥接与 Google AI Studio 原生视听模型 (`Lyria 3.5` + `Gemini 3.8 Flash TTS` + `Gemini Omni 1.2 Flash`)  
> 在线试玩：**[Game Jolt](https://gamejolt.com/games/liangshan-huahuapai/1125204)** · **[GitHub Pages](https://pan-yee.github.io/ai-game-couhuahua/)** · **[Netlify](https://couhuahua-panyee.netlify.app/)** · **[Cloudflare Pages](https://ai-game-couhuahua.pages.dev/)**  
> 仓库与发布包：**[GitHub Repository](https://github.com/pan-yee/ai-game-couhuahua)** · **[GitHub Release v1.3.0](https://github.com/pan-yee/ai-game-couhuahua/releases/tag/v1.3.0)**  
> 配套宣发文档：**[海内外一键推广文案包](SOCIAL_PROMO_KIT.md)** · **[10 天全平台内容日历](TEN_POST_CONTENT_CALENDAR.md)** · **[版本日志](../CHANGELOG.md)**

---

## 1. 全平台发布总览（11 端矩阵，与《喵塔叠叠乐》完全对齐）

| 平台 | 产物 / 标识 | 体积 | 当前状态 | 交付/上架链接与说明 |
| :--- | :--- | :--- | :--- | :--- |
| **Game Jolt** | `liangshan-huahuapai` (`1125204`) | **3.35 MB** | **已公开发布上线（免软著 HTML5 直玩）** | https://gamejolt.com/games/liangshan-huahuapai/1125204 （`v1.3.0` `450×800` 竖屏 + All Ages + 封面与 4 截图） |
| **TapTap 小游戏** | AppID: `1124735` (`开发版本 687316`) | **3.35 MB** | **`智能预审 0 风险通过` · 已提交审核（过审即发）** | 盼哥工作室 `V-20261203`（`512` 图标 + 纯净 `1920×1080` 宣传图 + 5 截图 + `taptap-h5-1.3.0.zip`，最低基础库 `2.4.0`） |
| **GitHub Pages** | `origin/main` + `og-cover.jpg` + `assets/audio/` | **3.2 MB** | **已上线（HTTP 200）** | https://pan-yee.github.io/ai-game-couhuahua/ （已配 OpenGraph/SEO 与仓库 Topics） |
| **Netlify** | `couhuahua-panyee` | **3.2 MB** | **已上线（HTTP 200）** | https://couhuahua-panyee.netlify.app/ （公开免登录） |
| **Cloudflare Pages** | `ai-game-couhuahua` | **3.2 MB** | **已上线（HTTP 200）** | https://ai-game-couhuahua.pages.dev/ （边缘缓存 + 双源容灾） |
| **itch.io** | `pan-yee/liangshan-huahuapai` (`5506455`) | **3.35 MB** | **全 5 截图 + AI 声明 + 包体已保存 · 待点人机验证切 Public** | `https://itch.io/game/edit/5506455`（已全部保存，只需完成人机校验点 `Public -> Save`） |
| **CrazyGames** | Draft `4721d531-96e8-4a9c-a38a-5333f34a4116` | **3.2 MB** | **53 个扁平 HTML5 文件已上传 & QA 预览 0 报错** | 本机 Chrome/Edge 点 `Go to QA -> Continue` 跨页传 `release/promo/cg-*.jpg` 三张封面后提交 |
| **Poki for Developers** | `developers.poki.com/guide/share` | **3.2 MB** | **游戏信息 + 3 张实机图已预填 · 待补姓名/邮箱提交** | 指向 `https://pan-yee.github.io/ai-game-couhuahua/` 与 Game Jolt 链接 |
| **微信小游戏** | `minigame/` + `wechat-minigame-1.3.0.zip` | **3.18 MB / 4 MB** | **打包验证通过（含二级加固脚本 `fortify:wechat`）** | 微信开发者工具导入 `minigame/` 或填写真实 `appid` 后执行 `npm run upload:wechat` |
| **抖音小游戏** | `douyin-minigame/` + `douyin-minigame-1.3.0.zip` | **3.18 MB / 4 MB** | **打包验证通过，待填 `tt...` AppID 上传** | 字节开发者工具导入 `douyin-minigame/`，已集成侧边栏复访与录屏接口 |
| **小红书小游戏** | `dist/xiaohongshu/` + `xiaohongshu-minigame-1.3.0.zip` | **3.17 MB / 4 MB** | **打包验证通过，待配 `XHS_APPID` 上传** | 执行 `npm run build:xiaohongshu` / `npm run upload:xiaohongshu` |

---

## 2. 一键构建、测试与上传命令

```powershell
# 1. 一键构建微信、抖音、小红书、TapTap 与海外 H5 全部 5 端包体（自动校验 ≤ 4MB 主包预算）
npm run build:all

# 2. 运行跨端单元测试（48张真牌核验、摆阵克毛驴、版本一致性、微信/抖音/小红书模拟运行与体积预算）
npm test

# 3. 本地试玩服务 (http://127.0.0.1:4173)
npm start

# 4. 微信小游戏 CI 密钥上传（需先在 minigame/project.config.json 填入真实 AppID）
$env:WECHAT_UPLOAD_KEY = "你的密钥路径\private.<appid>.key"
npm run upload:wechat

# 5. 小红书小游戏 CLI 上传
$env:XHS_APPID = "你的小红书AppID"
$env:XHS_UPLOAD_TOKEN = "你的小红书Token"
npm run upload:xiaohongshu
```

---

## 3. 合规商店资料库（国内免涉赌合规 / TapTap 智能预审 0 风险）

> **合规红线说明**：全界面与文案严格采用**国风单机民俗益智卡牌**包装，仅展示**墩数（够/刺）、荣誉竹筹与忠义星章**，不含任何筹码、元宝、金币输赢或真人对战字样。

### 国内平台（微信小游戏 / TapTap / 抖音 / 小红书）
- **推荐过审名称**：`梁山花牌局`（备选：`梁山花牌记` / `好汉花牌录`）
- **一句话简介（≤30 字）**：`国风木刻陕西48张传统花牌！三人十五张留三底，单机切磋掀牌破阵`
- **推荐类目**：`休闲益智` / `单机卡牌`
- **推荐标签**：`国风`、`水浒`、`传统民俗`、`单机卡牌`、`策略益智`、`木刻版画`
- **完整游戏简介**：
  > 《梁山花牌局》是一款融合**陕西传统四十八张窄长条纸骨牌（掀花花）**与**水浒梁山好汉木刻版画**的纯单机国风卡牌益智游戏：
  > - **严格 48 张真牌库（15×3 + 3 底牌）**：还原天牌、红八、卧牛、猛虎四张稀缺双牌，以及人牌、和牌、梅十、长三、板凳、斧头、红头、高脚七、铜锤六、毛驴十种四张点牌。
  > - **完整五阶段传统体验**：天眼窥底 → 叫掀坐庄 → 庄家 18 选 3 埋底 → 十五墩掀牌压制/暗扣垫牌 → 末墩绝杀抠底与够(5墩)/刺(8墩)卷轴结算。
  > - **原汁原味克制与组合技**：喜对至尊（天牌+红八）、牛虎双煞（卧牛+猛虎）、正宗摆阵（梅十·长三·板凳，专克毛驴三伏）、三伏炸牌与四张量子，搭配水墨金虎特效与古风国乐音效。
  > - **轻松上手单机切磋**：与豪爽的鲁智深、沉稳的花荣两位 AI 好汉同桌切磋，内置 48 张高清牌谱赏析、一键锦囊荐牌与双击成组选牌。
- **开发者的话（TapTap 智能预审 0 风险模板，无引导评价词）**：
  > 大家好，我是《梁山花牌局》的独立开发者。关中与西北民间流传的 48 张窄长条花花牌承载着几代人的茶余记忆，但传统纸牌规则对新玩家门槛较高。因此我尝试将老宣纸骨牌点阵与水浒绣像木刻结合，保留“三人十五张留三底、掀牌暗扣、摆阵克毛驴、末墩抠底”的核心韵味，同时加入牌谱图鉴、组合角标与单机 AI 切磋，让大家在碎片时间里也能轻松感受传统纸牌的策略乐趣。后续会继续打磨视听细节与更多民俗典故，感谢每一位体验本作的朋友。

### 海外平台（itch.io / Game Jolt / CrazyGames / Poki）
- **Title**：`Liangshan Huahuapai — Traditional 48-Card Shaanxi Folk Card Game`
- **Short Tagline**：`Authentic 48-card Chinese woodblock domino-card game with Water Margin heroes, trick-taking & combo counters!`
- **Tags (10)**：`card-game`, `traditional`, `chinese`, `woodblock`, `strategy`, `singleplayer`, `html5`, `casual`, `indie`, `puzzle`

---

## 4. 商店图包清单 (`release/promo/`)

1. `og-cover.jpg`（`1200×630`）：GitHub Pages OpenGraph / Game Jolt / CrazyGames 横版封面
2. `itch-cover.jpg`（`630×500`）：itch.io 标准封面
3. `icon-512.png`（`512×512`）：微信 / 抖音 / 小红书 / TapTap 方形应用图标
4. `xhs-cover.jpg`（`900×1200`）：小红书 3:4 竖版图文封面
5. `screenshots/01-lobby.png` ~ `05-scroll-settlement.png`：5 张 900×1600 高清实机截图（大厅、48张牌谱、天眼窥底叫庄、水墨金虎暴击、卷轴结算）
6. `trailer.mp4`（`720×1280` 9:16 24fps 12秒 H.264/AAC）：由 **Gemini Omni 1.2 Flash** 生成的电影级竖屏预告片（武松摔牌、金焰猛虎破牌而出、古风牌匾收尾，供抖音、微信视频号、小红书、TapTap 与 itch.io 投放）
7. `gameplay_demo.mp4`（`720×1280` 9:16 30fps 23.4秒 H.264/AAC）：由 **OhMyGame Desktop `game_use`** 实机录制的带原声完整实机试玩演示视频（天眼窥底 → 叫掀亮底 → 埋底 → 升级版「牛虎双煞」「三伏破阵」金虎暴击）
8. `bgm_teahouse_lyria35_full.mp3`（176 秒 4.14 MB）：由 **Lyria 3.5** 生成的完整 3 分钟茶馆古风原声母带（游戏中内置其 45 秒无缝循环精编版）
