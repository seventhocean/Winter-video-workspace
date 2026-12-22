# Winter 视频中央工作区

这里集中管理单期视频工程、共享依赖、素材链接、输出和交付。具体画面和创作方案留在单期工程，专项模板与制作能力由各自 Skill 维护。新真人口播由相邻的 Winter Video Agent 负责。

[工作区规则](AGENTS.md) · [制作入口](docs/video-skills.md) · [讲解片编排](docs/benchmark-tech-explainer.md) · [镜头索引](docs/shot-library.md) · [共享组件](shared/README.md) · [事件与质检](docs/timing-qa.md)

## 纯 AI 视频创作

看[发展路线与给 Gemini 的开工提示](docs/roadmap.md)。开工前按本期难点查[跨期经验](docs/episode-lessons.md)，收尾时补上复用结果、反例或新发现。真人出镜的口播片由相邻的 Winter Video Agent 制作。

## 开工

在根目录运行命令。新工程默认 16:9、1920×1080、30fps，日期按上海时间。默认值与路径集中在 [config.mjs](scripts/config.mjs)。按本期要求同步调整项目登记与实际合成。保留旧片原画幅。

```bash
npm run check
npm run check:remotion
npm run new:blank -- demo-film 2026-12-13
npm run link-asset -- 2026-12-13/demo-film "/原片绝对路径/source.mov" source.mov
```

`new:blank` 只建目录和登记，适合定制讲解与独立动画。按所用 Skill 编写入口。产品模板可直接选 `npm run new:shotcraft -- <项目名> [日期]`。旧知识讲解兼容入口是 `new:explainer`，旧口播兼容入口是 `new`。

| 按需检查 | 覆盖范围 |
| --- | --- |
| `npm run check` | 目录、脚本、Node、npm、FFmpeg、FFprobe 与共享依赖位置 |
| `npm run check:remotion` | 共享包版本和 Remotion CLI |
| `npm run check:hyperframes` | 固定版本 CLI 的离线可用性。需要预热时从根目录运行 `npm run hyperframes -- --version` |
| `npm run check:shotcraft` | 模板、依赖、Chrome 实际截图 |
| `npm run check:voice` | 仅检查配音 Skill 入口，不调用接口或消耗额度 |
| `npm run check:threeui` | 可选只读组件库 |
| `npm run check:explainer` | 旧讲解模板、制作说明与 GSAP |
| `npm run check:legacy` | 已停用的旧口播工程底座，仅限维护旧模板 |

默认直接读相邻的三大仓库与参考库。可分别用 `SHOTCRAFT_SKILL_ROOT`、`WINTER_VOICE_SKILL_ROOT`、`THREEUI_ROOT`、`WINTER_VIDEO_AGENT_ROOT`、`EXPLAINER_GSAP_PATH` 覆盖相应位置。`WINTER_VIDEO_CREATE_SKILL_ROOT` 只影响旧口播入口。

## 单期制作

```text
projects/<YYYY-MM-DD>/<项目名>/
├── project.json   项目登记、交付历史和保留策略
├── src/           本期画面与动画实现
├── public/        指向原片的硬链接及生成素材
├── work/          时间轴、字幕、分镜和质检
├── output/        可再生成的预览和渲染结果
└── edit/          可选的项目内部临时剪辑目录
```

`projects/` 不进入 Git。旧的 `projects/<项目名>/` 保持可用。同名工程用日期加项目名区分。原片留在 `~/Movies/Videos/`，硬链接共享内容，禁止原地编辑。Obsidian 仅保存文稿、事实口径、分镜和记录。所有项目共用根目录 `node_modules`。跨项目验证过的组件进入 `shared/`，工具缓存保留在 `cache/` 或原缓存目录。

```bash
npm run lint -- <项目>
npm run compositions -- <项目>
npm run studio -- <项目>
npm run still -- <项目> <Composition> <帧号>
npm run render -- <项目> <Composition> final.mp4 --crf=18
npm run qa -- <项目> output/final.mp4 work/字幕.srt --sheet
```

以上合成命令适合以 `src/index.ts` 为入口的 Remotion 项目。`lint` 优先使用本片 ESLint 配置，无配置时使用根目录的 Remotion 规则，再执行 TypeScript 检查。产品页面采集用 `npm run shotcraft:capture -- <项目>`。HyperFrames 使用 [专项命令](docs/video-skills.md)。正式渲染之前确认风格帧或短样片。

### 镜头设计与声音

从[镜头索引](docs/shot-library.md)按表达目的找例子，先定起幅、主动作和落幅，再接入[同一份事件时间轴](docs/timing-qa.md)。图册在本机生成，纯文字检索无需源片。最后一条命令只预览区间内的动作与声音，起止点可以用事件名或全片帧号。

```bash
npm run shots -- 对比
npm run shots -- --html
npm run cues -- <项目> --shot <起点> <终点>
```

## 正式交付与保留

```bash
npm run deliver -- <项目> output/final.mp4 "<当天目录>/edit" 成片.mp4
npm run deliver -- <项目> work/字幕.srt "<当天目录>/edit"
npm run deliver -- <项目> output/封面.png "<当天目录>/edit"
npm run verify -- <项目>
npm run projects
npm run retention -- <项目> keep
npm run retention -- <项目> 30
npm run cleanup
```

- 交付目标须在工作区外，默认交到当天目录的 `edit/`。脚本拒绝覆盖不同内容的同名文件，对源与目标执行 SHA-256 校验。
- MP4、MOV、M4V、WebM、MKV 文件名默认表示正式视频。交付历史视频时明确附加 `--role=history`。可用角色为 `video`、`cover`、`subtitle`、`attachment`、`history`。仅交附件或历史版时项目保持活跃。首次正式视频交付才开始计算保留期。`delivery` 优先指向最新正式视频，`deliveries` 保留全部当前登记。
- 用户明确采用后在制作记录中写明版本、配套字幕和检查范围。多版共存时可在本期 `project.json` 的 `adopted` 字段保存采用当日的交付记录快照，以 SHA-256 辨认，当前路径以 `deliveries` 为准。永久保留另外使用 `retention -- <项目> keep`。
- `lifecycle` 管理清理状态，交付记录不代表用户审美验收。最近一次新增交付起默认保留 30 天。相同路径和哈希重试不会改变期限。可显式调整为 1 至 3650 天（含 7 天）或 `keep`。保留策略修改、交付与确认清理互斥。运行意外中断后先核实进程再处理 `.lifecycle-lock`。
- `npm run verify` 核对所有当前交付。文件在外部改名后可运行 `npm run verify -- <项目> --relocate "<原登记完整路径>" "<现有完整路径>"`，只在新位置 SHA-256 一致时迁移登记。已被新版替代并删除的旧封面、旧字幕或非唯一旧成片可运行 `npm run verify -- <项目> --retire "<原登记完整路径>" [原因]` 归档至 `deliveryHistory`（拒绝作废唯一正式成片）。两者均不移动或删除文件、不缩短期限、不以工程内副本代替外部交付。
- `npm run cleanup` 只预览。项目已交付、到期、非永久保留，且所有当前登记文件仍在外部并通过哈希校验才列入可清理范围。数字为排除硬链接后的估算。明确确认后执行 `npm run cleanup -- <项目> --confirm`，省略项目会检查全部到期工程。确认时再次校验，按完整单期目录清理，保留根依赖、原片和外部交付。

## 维护

`npm run audit` 检查目录残留、登记、孤立脚本与项目内重复环境。`npm test` 在隔离目录运行回归测试。`npm run smoke` 依次运行基础检查、Remotion 检查和测试。`smoke:shotcraft` 用临时工程检查静帧与 30 帧短样片。`smoke:legacy` 仅针对可用的旧口播底座。历史流程仅供恢复旧工程时查阅。
