# AGENTS.md

这是 Winter 的开放视频工作区，负责单期工程、剪辑、动画和渲染。真人口播新片按上级 [路由表](../AGENTS.md) 进入独立的 Winter Video Agent。以下目录和交付规则适用于本工作区。

工作区只负责集中保存单期项目、共享依赖、素材链接、缓存、工程输出和正式交付；专项制作方法、校验器和工程模板归各自 Skill，跨项目的时间轴转换和技术检查归根目录脚本，不在工作区维护第二份 Skill 模板。

必须使用中文交流，项目文档也使用中文。

## 硬性规则

1. 所有新视频项目只创建在 `projects/<YYYY-MM-DD>/<项目名>/`；日期目录只负责归类，不是独立工程。旧的 `projects/<项目名>/` 工程保持原位并继续兼容。
2. 所有项目共用根目录唯一的 `node_modules`；禁止在 `projects/`、Obsidian 或 `/Users/winter/Movies/Videos` 中运行 `npm install`。
3. 原始口播与录屏保留在 `/Users/winter/Movies/Videos/<当天目录>/`，通过 `npm run link-asset` 链接，不复制大体积原片。
4. 项目源码、时间轴、生成素材和工程输出保留在本工作区。
5. 正式成片通过 `npm run deliver` 复制到当天目录的 `edit/`，必须完成 SHA-256 校验。
6. Obsidian 只保存口播稿、分镜、事实口径、制作记录和成片路径，不再保存可安装的视频工程。
7. 根目录的 `node_modules`、Remotion 浏览器、`~/.npm` 和 HyperFrames NPX 缓存属于共享工具缓存，默认保留。
8. 清理单期项目时不得删除共享依赖；先区分原始素材、最终资产、可再生预览和工具缓存。
9. 首次在本会话执行项目创建、制作或渲染前，读取本 AGENTS.md 和对应 Skill，并运行 `npm run check`；环境变化或出现相关故障时再复检。纯阅读、审阅和文案整理不以运行环境检查为前置。预检失败时定位受影响资源，只暂停依赖该资源的步骤，其余已授权工作继续。恢复历史项目状态时再读取 `docs/history/2026-07-28-workspace-handoff.md`，其中的历史流程按当前规则核对。正式渲染前按当前制作 Skill 完成风格帧／短样片确认，已有明确批准可按其范围复用。
10. 新纯动画和定制讲解使用 `npm run new:blank` 创建单期目录和登记，按所选引擎与 Skill 编写本片源码。产品模板使用 `new:shotcraft`。`new` 与 `new:explainer` 仅为历史兼容。旧底座缺失只影响对应入口，禁止重新挂载已停用的 Skill 或复制第二份模板。
11. `projects/` 是可删除的单期工作数据，不进入 Git；共享能力只能留在 Skill、根目录脚本或经过复用验证的 `shared/` 中。
12. 新项目默认在正式交付后保留 30 天；可调整为 7 天、其他天数或永久保留。自动清理只处理已交付且到期的完整项目目录，并必须再次验证交付文件的 SHA-256。
13. 新视频默认画幅为 16:9，未指定分辨率时采用 1920×1080／30fps；用户对本片有其他要求时以本片要求为准。保留历史项目原画幅，不批量改写。

## 常用外部目录

- `/Users/winter/Documents/Obsidian/Owner_known/02-AI自媒体/`：自媒体工作目录，常作为视频制作的素材来源。需要使用时，通过 `npm run link-asset` 链接到对应项目，不在此目录创建视频工程或安装视频依赖。
- `/Users/winter/Movies/Videos/`：视频存储目录。原始口播与录屏按当天目录保留，正式成片通过 `npm run deliver` 复制到当天目录的 `edit/`。
- `/Users/winter/Movies/VoiceRefs/`：Winter 个人黄金参考干声母带与豆包复刻速查卡（永久保留，独立于工作区 30 天自动清理）。
- `../winter-video-references/threeui/`：可选的 ThreeUI 视觉源码资产库（也可通过 `THREEUI_ROOT` 指向其他克隆）；只读取并把选中的 Community 源码复制进单期项目适配，不在仓库内安装依赖，不作为工作区硬依赖。

## 纯 AI 视频的跨期复用

本工作区优先发展无需真人出镜的 AI 视频。新片先看本期素材，再查[发展路线](docs/roadmap.md)和[跨期经验](docs/episode-lessons.md)。把适用的旧经验和这期要验证的变化写进已有分镜。收尾时将实际结果、适用条件或失败原因补回经验记录，明确哪些结论仍待确认。保持用户当期要求优先，避免为了复用而改变选题。

## 执行入口

- [日常命令与生命周期](README.md) · [当前制作路线](docs/video-skills.md) · [讲解片创作与参考镜头](docs/benchmark-tech-explainer.md) · [时间轴与成片质检](docs/timing-qa.md)。
- 工作区默认值、上海日期及本机外部路径以 [scripts/config.mjs](scripts/config.mjs) 为准。本片明确要求优先。画幅变动时同步项目登记、实际构图和渲染入口。项目名只用小写字母、数字和连字符。
- 首次制作前运行 `npm run check`，按所需能力选择 `check:remotion`、`check:hyperframes`、`check:shotcraft` 或 `check:threeui`。冷备 Skill 从三大仓库直读。
- 科技讲解先明确观众收益、真实证据、重点镜头和可留白处。写代码前按[讲解片规范](docs/benchmark-tech-explainer.md)在本期 `work/visual-storyboard.md` 写清每镜的词点、起幅、主动作、落幅和下一镜如何承接。用[镜头索引](docs/shot-library.md)按表达目的选参考，优先打磨开头、关键证据和结果。画面与拟音共用事件，检查镜内帧和跨镜预响。
- 视觉按题材选择。优先把真实操作、状态变化和前后差异拍清楚，避免整片套框、文字堆叠和无意义的持续推拉。阅读与截图时允许静止。[共享组件](shared/README.md)按需使用，背景、角标、运镜和音乐均由本片决定。个人配音按 [winter-voice-dubbing](../Winter-private-skill/winter-voice-dubbing/SKILL.md) 执行。
- 检查关键帧、终版 MP4 和小屏可读性，分别记录实测、实际观看与用户采用情况。交付后以 `project.json` 为准。附件或历史样片单独交付不启动清理。清理预览和确认须核验所有当前交付文件，异常跳过。
