# 事件时间轴与成片质检

## 1. 在同一时间轴定位动作和声音

保留最终旁白的词点数据。默认输入为 `src/timeline.json`，包含 `fps`、`totalFrames` 和 `segments`。每段的 `id` 标识段落，`words` 中的 `word` 按原始分词精确匹配。时间必须是全片绝对时间。边界优先读取 `startMs/endMs`，其次为秒数 `start/end`，最后为 `startFrame/endFrame`。可选 `captions` 用同样的边界字段和 `text`。已含 `cues: {名称: 绝对帧号}` 的旧版时间轴可直接转换。

以 Google AI Pro 的词点为例，将事件定义写在本期 `work/events.json`。

```json
{
  "apiTen": {
    "segment": "seg04_perk2_api",
    "word": "10",
    "offsetFrames": -14,
    "sfx": "click-camera.mp3",
    "sfxOffsetFrames": 0
  }
}
```

这个例子里口播锚点位于 f1362，动作和拟音都在 f1348。提前量是这一镜的选择。重复词用 `occurrence` 指定段内第几次，从 1 开始。默认对齐词首，词尾用 `"edge":"end"`。也可用 `"marker":"已有标记名"` 代替 `word`。缺词、歧义和越界会停止生成。**注意**：豆包语音对齐输出的中文 token 为单字，因此 `work/events.json` 中的中文 `word` 锚点应填写单字（如 `"英"`、`"套"`、`"置"` 并配合 `occurrence`），不要填多字词以免匹配失败。

```bash
npm run cues -- <项目> src/timeline.json --preview
npm run cues -- <项目> src/timeline.json
npm run cues -- <项目> src/timeline.json --check
```

预览只显示结果。生成命令更新 `work/sync/cues.json` 和 `work/sync/captions.srt`，请勿在这两个可再生文件中手改。`--check` 对比当前输入与生成物，配音调整后先更新原词点再运行。已有工程可逐镜接入，工具不会自动改写画面或混音代码。

## 2. 接入本片

在 `src/` 下启用 TypeScript 的 `resolveJsonModule`，用以下方式读取全片帧号。若处在 Remotion 的 `Sequence` 内，再减该段的起始帧。

```ts
import sync from "../work/sync/cues.json";
const revealFrame = sync.cues.apiTen.frame;
const caption = sync.captions.find(c => frame >= c.startFrame && frame < c.endFrame);
```

Python 混音在工程根目录运行时可从同一文件取得拟音标签和秒数。

```python
import json
from pathlib import Path

sync = json.loads(Path("work/sync/cues.json").read_text(encoding="utf-8"))
sounds = [(c["sfx"], c["sfxFrame"] / sync["fps"])
          for c in sync["cues"].values() if "sfx" in c]
```

`sfx` 只记录本期选定的声音标识。素材选择、音量、淡入淡出和混音由制作流程完成。无字幕的片子无需传入 SRT。

### 按镜核对音画

```bash
npm run cues -- 2026-12-21/ai-web-makeover --shot act02Site1 act02Site2
npm run cues -- 2026-12-21/ai-web-makeover --shot 2240 2790
```

两条命令等价。起止点支持事件名和绝对帧，含起点、不含终点。`--shot` 按动作所在镜头列出词点或标记、动作帧、局部帧、拟音和越界方向。读取原始时间轴和事件定义，不写工程文件。检查生成物是否过期另用 `--check`。本例时间轴的 117 条字幕经本期脚本整理为 110 条，验收时要传实际交付的 SRT。

- `dpCopy` 对应词点 f2717，点击和反馈音都在 f2713。镜头从 f2240 开始，故镜内为 f473。可以直接用 [shotTiming](../shared/README.md) 计算，禁止在子镜头里再减一次起点。
- `sfxAct02Site1` 的动作在镜内 f0，拟音在 f−4。用全片 f2236 混音，不能让子镜头截掉预响。跨界标记只检查拟音起点，不检测波形峰值或尾音。更换音源后须复听。
- 预览展示编排意图，最终检查还要看导出的画面与混音。逐帧核对目标在按下前已可辨、按下帧与反馈对齐、结果至少停到能读完。预留给口播的段落可以无拟音。

### 按动作选拟音

下列名称取自本机 Shotcraft 的 `template/public/audio/`，仅供选材，仓库不随附音频。项目有独立素材时按实际文件名填写。先听清主动作，再决定是否需要第二个声音。

| 动作 | 候选 | 对齐方式 |
| --- | --- | --- |
| 光标按下、切换标签 | `click-camera.mp3` | 短促起音贴按下帧，悬停时留白 |
| 复制成功、元素逐个出现 | `pop.mp3` | 贴结果出现的第一帧，密集项只标关键变化 |
| 从全景进入局部 | `whoosh-fast.mp3`、`swoosh-quick.mp3` | 让声音随位移开始，允许提前进入，落定后避开人声 |
| 选定唯一结果、揭晓 | `impact-cine.mp3` | 重音对准选中或落地，只留一个重点 |
| 阅读、实测数字、截图 | 留白或原始操作声 | 检查转场尾音是否盖住数字和结论 |

## 3. 检查实际输出

```bash
npm run qa -- <项目> output/final.mp4 work/sync/captions.srt --timeline=work/sync/cues.json --sheet
npm run qa -- <项目> output/silent.mp4 --silent
```

- 默认只读。完整解码视频和首条音轨，核对登记的尺寸和帧率。`--timeline` 对照总帧数与帧率，容许一帧取整误差。无声片用 `--silent`。解码失败、缺少预期音轨、规格不符、非法字幕时间或字幕越界会返回失败。
- 参考提示包括音视频流时长差超过 150 毫秒、响度超出参考区间、字幕重叠、停留不足 0.5 秒、超过两行或单行估算超过 20 个全角字符。短语和英文混排需结合实际画面判断。
- `--sheet` 更新本期 `work/qa/mobile.jpg`。每格宽 440 像素，均匀抽取 8 帧。检查关键操作是否能辨认、文字是否遮挡。再单独抽查入场、落定、转场和片尾（用 `ffmpeg` 抽帧时对每个目标时间点分别执行 `-ss <秒> -i <mp4> -frames:v 1`，避免多输出单命令复写同一帧导致漏检）。画面本身的可读性、数字发音与主观听感需要实际观看和试听。
