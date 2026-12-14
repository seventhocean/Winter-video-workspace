import {readFileSync, existsSync} from "node:fs";
import path from "node:path";
import {getProjectDir, writeWorkFile} from "./lib.mjs";
import {compileTiming, subtitles} from "./timing.mjs";

const [ref, input = "src/timeline.json", mode, ...more] = process.argv.slice(2);
if (more.length || (mode && !["--check", "--preview"].includes(mode)))
  throw new Error("用法 npm run cues -- <项目> [时间轴 JSON] [--preview|--check]");
const dir = getProjectDir(ref);
const read = (file) => JSON.parse(readFileSync(file, "utf8"));
const file = path.join(dir, "work", "events.json");
const data = compileTiming(read(path.resolve(dir, input)), existsSync(file) ? read(file) : {});
const output = {
  "cues.json": JSON.stringify(data, null, 2) + "\n",
  "captions.srt": subtitles(data),
};
if (mode === "--preview") console.table(data.cues);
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
  "字幕条数",
  data.captions.length,
  mode ?? "已生成 work/sync/cues.json 和 captions.srt",
);
