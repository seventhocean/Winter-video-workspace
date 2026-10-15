# 视频 Skill 使用索引

本页只记录工作区的选用入口与接入方式。Skill 的方法、代码和模板以各自源目录为准，不在工作区复制维护。已安装不代表整条制作路线已通过本机验证。

## 常用入口

| Skill | 用途 | 接入方式 |
| --- | --- | --- |
| [video-use](/Users/winter/Documents/Project/video-use/SKILL.md) | 已有视频的剪辑、转写、字幕、音频和成片检查 | `.codex/skills/video-use` 链接到独立源码仓库 |
| [winter-art-motion](/Users/winter/.codex/skills/winter-art-motion/SKILL.md) | 独立动画、解释动画、纸艺视频及口播内插动画 | `.codex/skills/winter-art-motion` 链接到全局目录 |
| [video-talkcraft](/Users/winter/.codex/skills/video-talkcraft/SKILL.md) | 用文稿、成品配音和素材编排讲解视频 | 全局安装，按任务调用 |
| [video-shotcraft](/Users/winter/.codex/skills/video-shotcraft/SKILL.md) | 网页、软件、产品宣传与单个产品镜头 | 全局安装；工作区提供初始化、页面采集和检查命令 |

## 按需补充

| Skill | 用途 | 接入方式 |
| --- | --- | --- |
| [huashu-art-motion](/Users/winter/.agents/skills/huashu-art-motion/SKILL.md) | 艺术动画、角色合成和图形解说 | 全局安装 |
| [anything2explainer](/Users/winter/.codex/skills/anything2explainer/SKILL.md) | 黑底 MG 科普讲解 | 全局安装 |
| [manim-video](/Users/winter/Documents/Project/video-use/skills/manim-video/SKILL.md) | 数学、算法和技术结构动画 | video-use 内置模块 |

辅助能力按任务选用：

- Remotion、HyperFrames：对应引擎的官方插件 Skill；读取当前安装版本，避免固定引用旧缓存路径。
- ChatCut：先读取 `chatcut:chatcut-plugin-basics`，区分 Hosted 与 Desktop，再使用相应剪辑、配音、生成或导出能力。
- imagegen、gen-video、小云雀：准备生成图片或视频素材；服务认证、额度和运行环境在执行前核对。
- winter-video-image-style：复用已确认的视频内插画风格。
- ah-douyin-clean-downloader：授权范围内的参考下载与逐字稿归档。
- winter-publish-check、dbs 内容类 Skill：发布检查和文案辅助。
- ThreeUI：工作区同级的可选视觉源码库，按需运行 `npm run check:threeui`，不作为独立制作流程。

## 执行边界

- 新视频默认 4:3、1440×1080／30fps；本片明确要求其他规格时以本片要求为准，保留历史工程原画幅。
- 单期工程、生成素材、分析过程和输出放在 `projects/<日期>/<项目名>/`，共享根目录依赖。
- 第三方 Skill 中的项目级安装步骤、默认输出目录与工作区规则冲突时，按工作区和用户要求适配。
- 正式交付使用 `npm run deliver`，目标位于工作区外，并核验 SHA-256。
- 工作区用于开放接入与单期制作；Winter Video Agent 的三条自有工作流在其独立仓库维护。

## 已下线入口

`winter-video-create`、`contact-wheel`、`gbro-collage-broll`、`winter-tiangong` 已可恢复地下线。`npm run new` 及旧口播底座检查仍从原私有仓库读取兼容源码，不重新启用 Skill。

`talking-head-recut`、`media-use` 和旧独立 HyperFrames 系列也已下线；HyperFrames 采用当前插件版。

安装精简与恢复证据保存在全局备份目录，不在工作区重复保存：

- [2026-10-06 清理记录](/Users/winter/.codex/skill-backups/2026-10-06-video-cleanup/)
- [2026-10-07 精简记录](/Users/winter/.codex/skill-backups/2026-10-07-video-trim/)

需要恢复时，使用对应目录 `removed/transaction.json` 调用原 Skill 管理器；先检查与当前安装是否冲突。工作区文件归位记录见 [2026-10-14 边界修复](history/2026-10-14-workspace-boundary-repair.md)。
