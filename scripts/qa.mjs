import {readFileSync} from "node:fs";
import {execFileSync, spawnSync} from "node:child_process";
import path from "node:path";
import {getProjectDir, writeWorkFile} from "./lib.mjs";
import {readProject} from "./project-lifecycle.mjs";
import {inspectSubtitles} from "./timing.mjs";

const args = process.argv.slice(2);
const flags = args.filter((a) => a.startsWith("--"));
const [ref, video, srt, ...other] = args.filter((a) => !a.startsWith("--"));
if (!video || other.length || flags.some((a) => !/^--(sheet|silent|timeline=.+)$/.test(a))) {
  throw new Error(
    "用法 npm run qa -- <项目> <成片路径> [字幕.srt] [--timeline=路径] [--sheet] [--silent]",
  );
}
const dir = getProjectDir(ref);
const project = readProject(dir);
const expected = project?.format ?? project;
const file = path.resolve(dir, video);
const errors = [],
  warnings = [];
const probe = JSON.parse(
  execFileSync("ffprobe", ["-v", "error", "-show_streams", "-show_format", "-of", "json", file], {
    encoding: "utf8",
  }),
);
const videoStream = probe.streams.find(
  (s) => s.codec_type === "video" && !s.disposition?.attached_pic,
);
const audio = probe.streams.find((s) => s.codec_type === "audio");
if (!videoStream) throw new Error("未找到视频流");
const [num, den] = videoStream.avg_frame_rate.split("/").map(Number);
const fps = num / den;
const duration = Number(videoStream.duration ?? probe.format.duration);
if (!Number.isFinite(duration) || duration <= 0 || !Number.isFinite(fps) || fps <= 0)
  throw new Error("时长或帧率无效");
const actual = {width: videoStream.width, height: videoStream.height, fps};
console.log(
  videoStream.codec_name,
  actual,
  "视频秒数",
  duration,
  "音频",
  audio?.codec_name ?? "无",
);
for (const key of Object.keys(actual)) {
  if (expected?.[key] && Math.abs(expected[key] - actual[key]) > 0.01)
    errors.push(`${key} 与登记值 ${expected[key]} 不符`);
}
const timelinePath = flags.find((a) => a.startsWith("--timeline="))?.slice("--timeline=".length);
if (timelinePath) {
  const t = JSON.parse(readFileSync(path.resolve(dir, timelinePath), "utf8"));
  if (
    !(
      Number.isFinite(t.fps) &&
      Math.abs(t.fps - fps) < 0.01 &&
      Number.isInteger(t.totalFrames) &&
      Math.abs(t.totalFrames - Number(videoStream.nb_frames ?? Math.round(duration * fps))) <= 1
    )
  )
    errors.push("时间轴帧数或帧率与视频流不符");
}
if (srt) {
  const stats = inspectSubtitles(
    readFileSync(path.resolve(dir, srt), "utf8"),
    duration,
    errors,
    warnings,
  );
  console.log("独立字幕", stats.count, "条，末条结束后", stats.tailSeconds.toFixed(2), "秒");
} else console.log("未提供独立字幕，跳过字幕检查");

if (!audio && !flags.includes("--silent")) errors.push("无音轨，若本片为无声片请加 --silent");
if (audio && Math.abs(Number(audio.duration) - duration) > 0.15)
  warnings.push("音视频流时长差超过 150ms");
const decode = spawnSync(
  "ffmpeg",
  [
    "-hide_banner",
    "-nostats",
    "-xerror",
    "-i",
    file,
    "-map",
    "0:" + videoStream.index,
    ...(audio ? ["-map", "0:" + audio.index, "-af", "ebur128=peak=true"] : []),
    "-f",
    "null",
    "-",
  ],
  {encoding: "utf8", maxBuffer: 16 * 1024 * 1024},
);
if (decode.status !== 0)
  throw new Error("全片解码失败 " + (decode.error?.message ?? decode.stderr.slice(-1200)));
if (audio) {
  const loudness = Number(decode.stderr.match(/Integrated loudness:\s+I:\s+(\S+) LUFS/)?.[1]);
  const peak = Number(decode.stderr.match(/True peak:\s+Peak:\s+(\S+) dBFS/)?.[1]);
  console.log("综合响度", loudness, "LUFS，真峰值", peak, "dBTP");
  if (!Number.isFinite(loudness) || !Number.isFinite(peak)) errors.push("音频测量失败或全静音");
  else {
    if (loudness < -15.5 || loudness > -13.5) warnings.push("响度超出知识讲解参考区间");
    if (peak > -1.5) warnings.push("真峰值高于 -1.5 dBTP");
  }
}
if (flags.includes("--sheet")) {
  const img = execFileSync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-i",
      file,
      "-map",
      "0:" + videoStream.index,
      "-vf",
      `fps=8/${duration}:round=up,scale=440:-2,tile=2x4:padding=4`,
      "-frames:v",
      "1",
      "-c:v",
      "mjpeg",
      "-q:v",
      "2",
      "-f",
      "image2pipe",
      "pipe:1",
    ],
    {maxBuffer: 16 * 1024 * 1024},
  );
  if (!img.length) throw new Error("无法生成小屏抽帧");
  writeWorkFile(dir, "qa", "mobile.jpg", img);
  console.log("已输出 work/qa/mobile.jpg，每格宽 440px，请目检文字和构图");
}
for (const warning of warnings) console.warn("复核", warning);
for (const error of errors) console.error("错误", error);
console.log(
  "技术检查",
  errors.length,
  "个错误，",
  warnings.length,
  "项待复核。视觉和听感需人工验收。",
);
if (errors.length) process.exitCode = 1;
