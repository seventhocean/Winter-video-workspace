# 工作区文件边界修复记录

日期：2026-10-14。

## 文件归位

| 原位置 | 当前位置 | 处理 |
| --- | --- | --- |
| output/plant-girls/2026-09-17 | projects/2026-09-17/plant-girls/ | 六张图片放入 public/generated/，原风格提示词放入 work/ |
| Videos/8月29lovart商单/opening-shot | projects/2026-08-29/lovart-opening-shot/ | 完整工程归位，out/ 改为 output/，原画幅与已有正式成片保留 |
| projects/2026-09-28/psychology-video-analysis | 原位 | 补充 project.json |
| projects/2026-10-07/tzfilm-reference-analysis | 原位 | 补充 project.json |

四个项目均登记为未交付的 active 项目，默认交付后保留 30 天；本次不推断历史交付、不设置删除日期。项目内 work/边界修复校验.json 保存修复前文件清单与 SHA-256。

迁移后、修改工程命令前，逐项核对 432 个原文件和 1 个符号链接，全部一致。其中包含两份参考分析目录的原文件核查。

Lovart 工程的 node_modules 旧软链与 .DS_Store 移入可恢复位置：
/Users/winter/.Trash/winter-workspace-boundary-2026-10-14-gndOIz

已有 Videos/edit 成片与原始素材保持原位；Videos 当期目录仅新增工程位置.md，说明工作区路径和续作命令。根目录旧 output/ 归位后已为空，空目录已移除。

## 工具修正

- scripts/new-shotcraft-project.mjs：新工程默认设置实际 Composition 为 1440×1080／30fps，并同步 project.json 和制作规格。只适配复制后的实例，上游 Skill 保持原样。上游示例采用 16:9，其具体镜头构图仍需在正式制作时按本片画幅调整。
- scripts/audit-workspace.mjs：缺少 project.json 现在会计入审计问题并返回失败，避免仅显示“缺失”却通过审计。
- Lovart 的旧 package.json 原文归档到 work/历史package.json，避免 Remotion 将项目视为独立依赖根并生成局部缓存。续作统一使用工作区命令，输出位于 output/。
- 首次旧工程编译验证发现并生成了局部浏览器及 Webpack 缓存，已移入上述恢复目录的 lovart-local-cache；复检使用根目录共享环境。

Skill 下线状态和其他已有工作区改动保持原状。本次没有创建用户成片或删除到期工程。

## 最终验证

- `npm run audit` 通过：13 个项目登记正常，无顶层残留、孤立脚本或项目内重复环境。
- `npm run check` 与 `npm run check:shotcraft` 通过。
- 实际创建初始化验证项目并枚举 Composition：AiflPromo 为 1440×1080／30fps。
- Lovart 迁移后再次编译并枚举 Composition：LovartOpening 保持 1920×1080／30fps；未重新产生项目内依赖目录。
- 临时撤去验证项目的登记文件，审计按预期返回失败并指出准确位置；验证后恢复。
- 初始化验证项目归入上述废纸篓恢复目录的 shotcraft-format-check，当前工作区保留 13 个实际项目。
- 最终逐项复核 432 个原文件 SHA-256、1 个原链接目标，全部一致；旧 package.json 原文也包含在核对中。
- 再次扫描 Videos 与自媒体 Obsidian 目录，未发现工程源码、工程清单或独立依赖环境残留。
- `git diff --check` 通过。

## 2026-10-15 整体复检与精简

- 工作区职责明确为开放制作底座，Winter Video Agent 的三条自有流程在独立仓库维护；Skill 索引精简为入口、边界和恢复位置。
- 交付与清理共用真实路径检查，拒绝工作区内部交付、回指工作区的软链和越级文件名；清理前仍逐个核对成片 SHA-256。
- 审计补充失效 Skill 入口及项目内依赖软链检查。旧底座冒烟测试改为解析保留源码位置，并检查校验器自测、编译与静帧；草稿占位时间轴不作为制作验收结果。
- 找回两份已移动的成片，核对原登记哈希一致后仅更新交付路径。随后按现有 30 天策略删除已到期的服务器与 SSH、IP 与端口两个完整工程，实际释放约 221 MiB 独占数据；原片和正式成片保留。
- 未到期项目、未交付项目、共享依赖和工具缓存继续按原策略保留；测试工程与过程文件不提交。
