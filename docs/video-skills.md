# 视频制作路线

先按 [Project 路由表](../../AGENTS.md) 选择工作区。以下路径按本机 Project 目录布局解析。新片用本工作区的 [当前规格](../AGENTS.md)，历史工程按项目登记和实际合成保留。

本工作区以纯 AI 视频为主。先按[发展路线](roadmap.md)和[跨期经验](episode-lessons.md)确定本期要验证的画面，再按下表选择执行入口。

| 任务 | 选用入口 | 先验证什么 |
| --- | --- | --- |
| 真人口播新片 | [Winter Video Agent](../../winter-video-agent/skills/winter-video-agent/SKILL.md) | 在其独立仓库执行，不要求本工作区的旧口播底座 |
| 科技讲解、实操演示、独立动画 | [讲解片规范](benchmark-tech-explainer.md)、[镜头索引](shot-library.md) 和当前引擎的制作 Skill | `new:blank` 只建目录和登记，按本片内容定制 |
| React、逐帧动画、Three.js、p5.js | 当前客户端 Remotion 插件或根目录共享依赖 | `npm run check:remotion`。Remotion 的入口为 `src/index.ts` |
| HTML 和网页混剪 | [HyperFrames](../../Winter-third-party-skill/hyperframes/SKILL.md) 或当前插件 | `npm run check:hyperframes` 离线检查固定版本。用 `npm run hyperframes -- lint <项目目录>` 和 `inspect` 检查 HTML |
| 网页和产品宣传 | [video-shotcraft](../../Winter-third-party-skill/video-shotcraft/SKILL.md) | `npm run check:shotcraft`。模板用 `new:shotcraft`，也可按需读单个镜头配方。确认脱敏数据后采集 2x 页面和布局 |
| ThreeUI 组件 | [源码参考库](../../winter-video-references/threeui/) | `npm run check:threeui`。只复制获选的 Community 源码到本期适配 |
| 自动配音 | [winter-voice-dubbing](../../Winter-private-skill/winter-voice-dubbing/SKILL.md) | 豆包 2.0 专属克隆 `S_pGGnXXl12`，`seed-icl-2.0`，带 `--instruction`、`--speech-rate 10`、`--subtitle`。声线和语速变动后更新词点 |
| 一手官网证据 | [web-access](../../Winter-third-party-skill/web-access/SKILL.md) | 明确所需页面与证据，确认个人和敏感信息处理情况 |

## 专项能力

私有仓库按需直读 `gen-image`、`gen-video`、`winter-cover-style`、`winter-video-image-style`、`winter-publish-check` 和 `ah-douyin-clean-downloader`。第三方仓库的 `dbs` 系列用于文案，精选动效 Skill（`disney-animation-rule-skill`、`brand-launch-video-star`、`fisheye-motion`、`ruler-progress-render`）可按需直读用于动效张力与微组件设计。按授权范围处理参考下载和逐字稿。全局 Skill 列表不决定本地仓库是否可用。

## 历史兼容

- `npm run new:explainer` 使用 [旧知识讲解模板](../../winter-video-agent/skills/winter-video-agent/references/knowledge-explainer.md) 和参考库中的 GSAP。模板与脚本路径分开配置。只有该入口需要这两项。
- `npm run new`、`check:legacy`、`smoke:legacy` 仅供原 `winter-video-create` 兼容底座可用时维护旧模板。`winter-art-motion` 已下线。保留旧片源码，勿重建全局挂载。
- [video-use](../../video-use/SKILL.md) 与其 [Manim 模块](../../video-use/skills/manim-video/SKILL.md) 只用于旧版粗剪和数学动画参考。`anything2explainer` 可按需查看黑底动效。历史清理依据见 [边界修复记录](history/2026-10-14-workspace-boundary-repair.md)。
