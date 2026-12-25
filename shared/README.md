# 跨期共享组件

[cinema/index.tsx](cinema/index.tsx) 提供 Remotion 讲解片的常用部件。先按[镜头索引](../docs/shot-library.md)选表达方式，组件随镜头选用。尺寸和字号以 1920×1080 为参考，小屏另做检查。图像、字体、音频和本期的视觉设计留在各自工程。

| 部件 | 适用情况 | 调用时注意 |
| --- | --- | --- |
| `DotMatrixStage` | 界面周边留白较大，用环境色托住主体 | 先取视频，再取图片，缺省用渐变。媒体路径相对 public。点阵跟随传入的相机参数 |
| `CinemaCaptionBar` | 深底无框字幕 | 传入当前时间坐标下的起止帧。暖纸/深底交替的自动双色无框大字写法参考 `2026-12-21/ai-web-makeover/src/rework/Full.tsx` |
| `CornerCredit`、`ChapterMark` | 署名或章节定位 | 暖纸底可对 `CornerCredit` 套 `filter: invert(1)` 自动反色；和应用导航、画面标签冲突时让出位置 |
| `TiltFrame3D` | 斜入场、透视转正 | 由调用方传逐帧角度和位移。看文字时回正 |
| `VirtualCursor` | 路径移动、按下和涟漪 | 路径帧严格递增，坐标相对定位容器。默认用当前 Sequence 的帧，也可传 `localFrame` |
| `PhysicalKeycap` | 快捷键或动词的按下反馈 | 用事件控制 `pressed` 的起止，两种状态由调用方切换 |
| `shotTiming` | 场景、子镜头与拟音对齐 | 全片帧进入，返回 Sequence 参数和镜内帧。[换算与示例](../docs/timing-qa.md) |

## 嵌套镜头

下例放在 `projects/<日期>/<项目>/src/` 下，使用网页改造的事件名。路径坐标仅演示写法，实际点击位置需从画面量取。

```tsx
import {Sequence} from "remotion";
import {shotTiming, VirtualCursor} from "../../../../shared/cinema";
import sync from "../work/sync/cues.json";

const act = shotTiming(sync, "act02Start", "act03Start");
const site = shotTiming(sync, "act02Site1", "act02Site2", act);

export const Demo = () => (
  <Sequence name="参考" {...act.sequence}>
    <Sequence name="切换与复制" {...site.sequence}>
      <VirtualCursor waypoints={[
        {frame: site.at("dpSwitch"), x: 320, y: 240, click: true},
        {frame: site.at("dpCopy"), x: 820, y: 620, click: true},
      ]} />
    </Sequence>
  </Sequence>
);
```

这里子镜头从幕内第 506 帧开始，复制发生在子镜头第 473 帧。已有子 Sequence 时直接用默认时钟。如果光标放在幕内、没有子 Sequence，先限制显示范围，再传 `localFrame={actFrame - site.sequence.from}`。不要重复扣起点。音效预响交给全片轨处理。
