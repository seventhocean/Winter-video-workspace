# Winter 视频中央工作区

这里是开放的视频制作工作底座：按需调用第三方或个人 Skill，统一管理单期工程、共享依赖、素材链接、渲染和交付。

Winter Video Agent 在独立仓库维护口播、产品宣传和知识讲解三条自有工作流；两边分别维护自己的流程与运行环境，不互相作为硬依赖。本工作区保留管理工具，制作方法与模板继续归各自 Skill。

新视频默认 4:3（1440×1080／30fps），本片明确要求其他比例时按本片要求执行。视频剪辑、动画和素材的入口分工见 [视频 Skill 使用索引](docs/video-skills.md)，其中记录了精简后的常用入口及可恢复的停用记录。

## 长期保留

```text
package.json / package-lock.json   共享依赖清单
node_modules/                      所有项目共用的依赖
scripts/                           建项目、素材链接、检查、渲染、交付和清理工具
.codex/skills/                     Skill 入口链接，真实 Skill 保存在各自仓库
shared/                            至少被两个真实项目验证过的公共组件
cache/                             确实会跨项目复用的工具缓存
docs/history/                      只在恢复旧工程时查阅的历史记录
```

## 单期工作目录

```text
projects/<YYYY-MM-DD>/<项目名>/
├── project.json   项目身份、交付记录和保留策略
├── src/           本期画面与动画代码
├── public/        指向 Videos 原片的硬链接，以及本期生成素材
├── work/          时间轴、字幕、分镜和 QA 过程文件
├── output/        可再生成的预览和渲染结果
└── edit/          工程内部的临时剪辑文件
```

`projects/` 整体不进入 Git。删除一个完整的单期目录不会删除根目录依赖、其他项目、Skill、`Videos` 原片或已交付成片。

## 外部长期内容

- 原始口播和录屏：`/Users/winter/Movies/Videos/<当天目录>/`
- 正式成片：当天目录的 `edit/` 或用户明确指定的交付目录
- 口播稿、分镜和制作记录：Obsidian

## 日常使用

```bash
# 旧口播底座的兼容入口，默认交付后保留 30 天
npm run new -- <项目名> <YYYY-MM-DD>

# 零拷贝链接原片
npm run link-asset -- <日期/项目名> <原片绝对路径> source.mov

# 查看所有项目、状态和真正可释放的空间
npm run projects

# 审计顶层残留、孤立脚本、缓存和项目内重复依赖
npm run audit

# 改为交付后保留 7 天、30 天或永久保留
npm run retention -- <日期/项目名> 7
npm run retention -- <日期/项目名> 30
npm run retention -- <日期/项目名> keep

# 交付并累计登记每个正式文件的 SHA-256、交付时间和预计删除日
npm run deliver -- <日期/项目名> output/final.mp4 <交付目录> <文件名>

# 只预览达到清理条件的工程
npm run cleanup

# 删除到期工程；仍会逐个验证正式成片存在且 SHA-256 一致
npm run cleanup -- --confirm
```

清理以完整单期目录为边界。未交付、永久保留、尚未到期，或任一已登记交付文件缺失、哈希变化、实际位置仍在工作区内的项目都会被跳过。交付命令也拒绝把工作区内部文件登记为正式交付，包括指回工作区的符号链接。

日常整理先运行 `npm run audit` 和 `npm run cleanup`；确认范围后用 `npm run cleanup -- --confirm` 清理到期项目。Git 只保留管理脚本、依赖清单、Skill 入口与简明说明，单期视频、图片、分析过程和缓存均不提交。

新纯动画项目使用当前常用入口 `winter-art-motion`，其初始化底座默认 4:3：

```bash
python3 /Users/winter/.codex/skills/winter-art-motion/scripts/pipeline.py init \
  --workspace /Users/winter/Documents/Project/Winter-video-workspace \
  --name <项目名> --date <YYYY-MM-DD>
```
