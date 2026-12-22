import {spawnSync} from "node:child_process";
import {
  existsSync,
  readFileSync,
  readdirSync,
  writeFileSync,
  mkdirSync,
  renameSync,
  rmSync,
} from "node:fs";
import {homedir} from "node:os";
import path from "node:path";
import {pathToFileURL} from "node:url";
import {workspaceRoot} from "./lib.mjs";

const sources = {
  A: "AI一个月剪了90条视频",
  B: "Gemini别只聊天",
  C: "不会剪辑照样出片",
  W: "让 AI 把网页改好看 · 采用版",
};

export function parseShots(text) {
  const shots = [];
  const ids = new Set();
  for (const line of text.split(/\r?\n/)) {
    if (!line.startsWith("|") || /^\|\s*(编号|---)/.test(line)) continue;
    const fields = line
      .split("|")
      .slice(1, -1)
      .map((x) => x.trim());
    const [id, title, range, points, enter, move, exit, caution] = fields;
    if (fields.length !== 8 || fields.some((x) => !x) || !/^[ABCW]\d{2}$/.test(id) || ids.has(id))
      throw new Error("镜头编号重复或列格式错误 " + id);
    ids.add(id);
    const bounds = range.split("–").map(Number);
    const times = points.split(/\s+/).map(Number);
    const [start, end] = bounds;
    if (
      bounds.length !== 2 ||
      times.length !== 3 ||
      ![...bounds, ...times].every(Number.isFinite) ||
      !(
        0 <= start &&
        start <= times[0] &&
        times[0] < times[1] &&
        times[1] < times[2] &&
        times[2] < end
      )
    )
      throw new Error("观察点必须递增且在镜头内 " + id);
    shots.push({id, title, range, times, enter, move, exit, caution, source: sources[id[0]]});
  }
  if (!shots.length) throw new Error("镜头表为空");
  return shots;
}

function sourceFile(key) {
  if (key === "W")
    return path.join(
      workspaceRoot,
      "projects/2026-12-21/ai-web-makeover/output/ai-web-makeover-redesign-1080p60.mp4",
    );
  const dir = process.env.WINTER_REFERENCE_DIR || path.join(homedir(), "Downloads", "示例");
  if (!existsSync(dir)) return;
  const matches = readdirSync(dir).filter(
    (name) => name.startsWith(sources[key]) && /\.mp4$/i.test(name),
  );
  if (matches.length === 1) return path.resolve(dir, matches[0]);
}

function frame(file, time) {
  const result = spawnSync("ffmpeg", [
    "-nostdin",
    "-v",
    "error",
    "-ss",
    String(time),
    "-i",
    file,
    "-frames:v",
    "1",
    "-vf",
    "scale=720:-2",
    "-q:v",
    "4",
    "-f",
    "image2pipe",
    "-c:v",
    "mjpeg",
    "-",
  ]);
  if (result.status !== 0 || !result.stdout?.length)
    throw new Error("抽帧失败，请检查 FFmpeg 和源片时长 " + time + " 秒");
  return "data:image/jpeg;base64," + result.stdout.toString("base64");
}

const escape = (s) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

function article(shot) {
  const {id, title, range, times, enter, move, exit, caution, source} = shot;
  const file = sourceFile(id[0]);
  const available = file && existsSync(file);
  if (!available) console.warn(id, "未找到唯一源片，仅生成文字");
  const figures = [enter, move, exit].map((label, i) => {
    const image = available
      ? `<button aria-label="放大第 ${i + 1} 帧"><img src="${frame(file, times[i])}" alt="${escape(label)}"></button>`
      : "";
    return `<figure>${image}<figcaption><b>${times[i]}s</b> ${escape(label)}</figcaption></figure>`;
  });
  return `<article id="${id}"><small>${escape(source)}　/　${range}s　${available ? `<a href="${pathToFileURL(file).href}#t=${times[0]}">查看本地源片 ↗</a>` : "缺少唯一源片"}</small>
  <h2><b>${id}</b>　${escape(title)}</h2><section>${figures.join("")}</section><p>注意　${escape(caution)}</p></article>`;
}

function main(args) {
  const html = args.includes("--html");
  const query = args
    .filter((x) => x !== "--html")
    .join(" ")
    .trim()
    .toLowerCase();
  const data = readFileSync(path.join(workspaceRoot, "docs/shot-library.md"), "utf8");
  const shots = parseShots(data).filter((row) =>
    Object.values(row).join(" ").toLowerCase().includes(query),
  );
  if (!shots.length) throw new Error("没有匹配镜头，请试试 对比、质检 或 W03");
  if (!html) {
    for (const s of shots)
      console.log(
        s.id,
        s.title,
        s.range + "s",
        s.source,
        "\n ",
        s.enter,
        "→",
        s.move,
        "→",
        s.exit,
        "\n  注意",
        s.caution,
      );
    return;
  }
  const page = readFileSync(path.join(workspaceRoot, "docs/shot-library.html"), "utf8").replace(
    "<!-- shots -->",
    () => shots.map(article).join("\n"),
  );
  const cache = path.join(workspaceRoot, "cache");
  mkdirSync(cache, {recursive: true});
  const name = query ? "shot-library-" + shots.map((s) => s.id).join("-") : "shot-library";
  const dest = path.join(cache, name + ".html");
  const tmp = dest + "." + process.pid + ".tmp";
  writeFileSync(tmp, page, {flag: "wx"});
  try {
    renameSync(tmp, dest);
  } finally {
    rmSync(tmp, {force: true});
  }
  console.log(shots.length, "条镜头", dest);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  main(process.argv.slice(2));
