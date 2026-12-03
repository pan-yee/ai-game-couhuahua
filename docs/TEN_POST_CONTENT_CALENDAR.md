# 《梁山花牌局》10 天全平台内容发布与增长日历 (`v1.3.0`)

> 参照《喵塔叠叠乐》冷启动零预算内容矩阵，兼顾国内民俗破圈（小红书 / 抖音 / 视频号 / TapTap / B站 / V2EX）与海外独立游戏社区（itch.io / Game Jolt / X / Reddit / Bluesky / Hacker News）。

| 天数 | 目标渠道 | 发布形式与素材 | 核心主题 / 钩子 | 避坑提醒 |
| :--- | :--- | :--- | :--- | :--- |
| **Day 1** | **GitHub / itch.io / Game Jolt** | 上传 `liangshan-huahuapai-h5-1.3.0.zip` + `itch-cover.jpg` + 5 张截图 | 首发上线 & 发布英文 Devlog | 勾选 `Play in browser`，视口设为 `450×800` 竖屏 |
| **Day 2** | **X (Twitter) + Bluesky** | 2 条 Thread + `trailer.mp4`（12s 电影预告片） | Ming woodblock hero art + 48-card folk trick-taking | 控制单条 ≤280/300 字符，首条带直链与视频 |
| **Day 3** | **小红书（图文 #1）** | 5 图轮播（`xhs-cover.jpg` + 4 张实机图） | 「把陕西48张传统花花牌做成了水浒木刻手游」 | 标题严格 ≤20 字，强调纯单机绿色民俗切磋 |
| **Day 4** | **抖音 + 微信视频号（视频 #1）** | 直接发布 `release/promo/trailer.mp4`（12s） | 武松摔牌金焰猛虎跃出牌桌（高完播视觉钩子） | 黄金前 3 秒无黑屏，话题带 `#陕西民俗 #独立游戏` |
| **Day 5** | **TapTap 社区 + 开发者中心** | 上传 `taptap-h5-1.3.0.zip` + 站内实机展示帖 | 48 张真牌库与「摆阵克毛驴」机制科普 | **绝不放站外链接**、绝不在「开发者的话」引导好评 |
| **Day 6** | **V2EX `/go/share` + Hacker News** | 技术复盘帖 + 直链试玩 | 零依赖 Canvas 2D 高 DPI 烘焙 + 3.18MB 跨 9 端实践 | 标题克制偏工程复盘，避免夸张感叹号 |
| **Day 7** | **Reddit (`r/WebGames` / `r/indiegames`)** | Link Post + 评论区开发者手记 | Non-Western traditional 48-card domino-card strategy | 遵守版规直接给可玩链接，先回答玩法与控制 |
| **Day 8** | **抖音 + B站 + 小红书（视频 #2）** | 直接发布 `release/promo/gameplay_demo.mp4`（23.4s） | 实机一局演示：天眼窥底 → 牛虎双煞 → 三伏破阵 | 展示真机古筝原声与好汉配音，引导评论认牌 |
| **Day 9** | **CrazyGames + Poki 审核跟进** | 上传 `crazygames-h5-1.3.0.zip` + `og-cover.jpg` | 完善海外商店元数据与实机 QA 零报错提交 | 确认零外部 CDN 依赖与自适应竖屏黑边居中 |
| **Day 10** | **微信 / 抖音 / 小红书小游戏提审** | 填入正式 AppID 后执行 `upload:wechat` / `upload:xiaohongshu` | 上架国内小游戏商店并复盘 10 天自然流量与留存 | 微信端可按需跑 `npm run fortify:wechat` 二级加固 |
