# Changelog

所有面向玩家与多平台发行的重要变更均记录于此（版本号与 `package.json` 及 `minigame/analytics.js` 严格同步）。

## [1.3.0] - 2026-12-03

- **全平台 9 端正式发包与《喵塔叠叠乐》同级工程化补全**：
  - `npm run build:all` 一键输出全部 6 大离线发包 ZIP：`wechat-minigame-1.3.0.zip`、`douyin-minigame-1.3.0.zip`、`xiaohongshu-minigame-1.3.0.zip`、`taptap-h5-1.3.0.zip`、`liangshan-huahuapai-h5-1.3.0.zip`、`crazygames-h5-1.3.0.zip`（小游戏三端均严格 `< 4.00 MB`）。
  - 补齐微信小游戏二级代码加固脚本 `scripts/fortify-wechat.js`（`npm run fortify:wechat`）、海内外一键推广文案包 `docs/SOCIAL_PROMO_KIT.md` 与 10 天内容排期 `docs/TEN_POST_CONTENT_CALENDAR.md`。
- **猛虎暴击特效与牌桌手感升级（OhMyGame `game_use` 真机实测打磨）**：
  - 新增初瞬金焰闪光（Hit-Flash）、24 道放射水墨金芒速度线与明代双金线雕花朱砂金匾（带四角铆钉、流光扫过、左右朱红金穗流苏与小篆方印「煞/破/绝」）。
  - 优化玩家吃墩 `+N墩` 飘字至中央暗金胶囊区（完全不遮挡手牌与提示条），新增一键选组金箔花瓣微爆粒子。
- **OhMyGame Studio 桌面预览与实机演示视频**：
  - 适配 `dev`/`build`/HTTP `206 Range` 契约与 `window.__OHMYGAME_PLAYTEST__` 固定种子桥接，原生录制 23.4 秒 9:16 真机带原声演示视频 `release/promo/gameplay_demo.mp4`。

## [1.2.0] - 2026-12-03

- **Google AI Studio 原生视听升级**：
  - 接入 **Lyria 3.5** 古风茶馆古筝/琵琶/竹笛原声配乐（45 秒无缝循环版 + 176 秒完整母带），语音播报结束自动回升背景音（Ducking）。
  - 接入 **Gemini 3.8 Flash TTS** 6 段水浒好汉中文语音（`Fenrir` / `Orus` / `Charon` 三声线），设置页支持独立开关与试听。
  - 接入 **Gemini Omni 1.2 Flash** 12 秒 9:16 电影级宣传片 `release/promo/trailer.mp4`。

## [1.1.0] - 2026-12-03

- **多轨音频系统与 OhMyGame 设计画布初版接入**：
  - `src/audio.js` 同时兼容 Web `HTMLAudioElement` 与小游戏 `InnerAudioContext`，支持切后台自动暂停/恢复。
  - 建立 `canvas/` 设计与资产画布（主 GDD + 资产索引 + 分组节点与布局），通过 `canvas_check` 校验。

## [1.0.0] - 2026-12-03

- **《梁山花牌局 · 陕西四十八张传统花花牌》首发**：
  - 严格实现 `15 × 3 + 3 = 48` 张陕西传统窄长条纸骨牌与明代水浒木刻牌面（含「摆阵克毛驴」「喜对至尊」「牛虎双煞」「三伏」「四张量子」「天眼窥底」「绝杀抠底」「够/刺」结算）。
  - 完整上线 GitHub Pages、Netlify、Cloudflare Pages，同步构建微信/抖音/小红书小游戏与 TapTap/海外 H5 上传包。
