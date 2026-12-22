import {readFileSync, existsSync} from "node:fs";
import path from "node:path";
import {getProjectDir, writeWorkFile} from "./lib.mjs";
import {compileTiming, subtitles} from "./timing.mjs";
import {shotTiming} from "./shot-timing.mjs";

const [ref, ...args] = process.argv.slice(2);
const input = args[0] && !args[0].startsWith("--") ? args.shift() : "src/timeline.json";
const [mode, ...more] = args;
if (
  !ref ||
  (mode === "--shot"
    ? more.length !== 2
    : more.length || (mode && !["--check", "--preview"].includes(mode)))
)
  throw new Error("用法 npm run cues -- <项目> [时间轴 JSON] [--preview|--check|--shot 起点 终点]");
const dir = getProjectDir(ref);
const read = (file) => JSON.parse(readFileSync(file, "utf8"));
const file = path.join(dir, "work", "events.json");
const data = compileTiming(read(path.resolve(dir, input)), existsSync(file) ? read(file) : {});
const output = {
  "cues.json": JSON.stringify(data, null, 2) + "\n",
  "captions.srt": subtitles(data),
};
if (mode === "--shot") {
  const point = (arg) => (/^\d+$/.test(arg) ? Number(arg) : arg);
  const shot = shotTiming(data, point(more[0]), point(more[1]));
  const rows = Object.entries(data.cues)
    .filter(([, cue]) => cue.frame >= shot.startFrame && cue.frame < shot.endFrame)
    .sort((a, b) => a[1].frame - b[1].frame)
    .map(([name, cue]) => {
      const sound = cue.sfx ? shot.soundAt(name) : undefined;
      return {
        事件: name,
        锚点: cue.anchorFrame ?? "—",
        全片帧: cue.frame,
        镜内帧: shot.at(name),
        拟音: cue.sfx ?? "—",
        镜内声帧: sound ?? "—",
        跨界: sound < 0 ? "预响" : sound >= shot.sequence.durationInFrames ? "滞后" : "",
      };
    });
  console.log(
    "镜头起始帧",
    shot.startFrame,
    "持续帧数",
    shot.sequence.durationInFrames,
    "帧率",
    data.fps,
  );
  console.table(rows);
} else if (mode === "--preview") console.table(data.cues);
else
  for (const [name, content] of Object.entries(output)) {
    if (mode === "--check") {
      if (readFileSync(path.join(dir, "work", "sync", name), "utf8") !== content)
        throw new Error("时间轴结果过期，请重新运行 cues " + name);
    } else writeWorkFile(dir, "sync", name, content);
  }
console.log(
  "事件数",
  Object.keys(data.cues).length,
  "时间轴字幕条数",
  data.captions.length,
  mode ?? "已生成 work/sync/cues.json 和 captions.srt",
);
