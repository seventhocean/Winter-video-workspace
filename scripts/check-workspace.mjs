import {existsSync, readFileSync} from "node:fs";
import path from "node:path";
import {spawnSync} from "node:child_process";
import {listProjectDirs, remotionBin, workspaceRoot} from "./lib.mjs";
import {sources, explainerTemplate, explainerFiles} from "./config.mjs";

const mode = process.argv[2] ?? "base";
const errors = [];
function checkFiles(root, files) {
  for (const name of files) {
    const file = path.join(root, name);
    if (!existsSync(file)) errors.push("缺少 " + file);
  }
}
function checkCommand(command, ...args) {
  const result = spawnSync(command, args, {encoding: "utf8", timeout: 30000});
  if (result.status !== 0)
    errors.push(
      `命令不可用 ${command} ${args.join(" ")} ${result.error?.message || result.stderr || ""}`,
    );
  else console.log(result.stdout.trim().split("\n")[0]);
}
const manifest = JSON.parse(readFileSync(path.join(workspaceRoot, "package.json"), "utf8"));
switch (mode) {
  case "base": {
    checkFiles(workspaceRoot, [
      "package-lock.json",
      "README.md",
      "node_modules",
      "projects/.gitkeep",
      "cache",
      "shared",
      "docs/history",
      ...Object.values(manifest.scripts).flatMap(
        (command) => command.match(/scripts\/[\w.-]+\.mjs/g) ?? [],
      ),
    ]);
    for (const project of listProjectDirs()) {
      if (existsSync(path.join(project, "node_modules")))
        errors.push("项目存在独立依赖 " + project);
    }
    for (const name of ["node", "npm", "ffmpeg", "ffprobe"])
      checkCommand(name, name.startsWith("ff") ? "-version" : "--version");
    break;
  }
  case "voice":
    checkFiles(sources.voice, ["SKILL.md"]);
    break;
  case "remotion":
    for (const [name, version] of Object.entries({
      ...manifest.dependencies,
      ...manifest.devDependencies,
    })) {
      if (!/^(remotion$|@remotion\/|react$|react-dom$|eslint$|typescript$)/.test(name)) continue;
      const file = path.join(workspaceRoot, "node_modules", name, "package.json");
      if (!existsSync(file) || JSON.parse(readFileSync(file, "utf8")).version !== version)
        errors.push("请核对根依赖 " + name + "@" + version);
    }
    checkCommand(remotionBin, "versions");
    break;
  case "hyperframes": {
    const pkg = manifest.scripts.hyperframes.match(/hyperframes@[\d.]+/)[0];
    checkCommand("npx", "--offline", "--yes", pkg, "--version");
    break;
  }
  case "explainer":
    checkFiles(explainerTemplate, explainerFiles);
    checkFiles(sources.agent, ["skills/winter-video-agent/references/knowledge-explainer.md"]);
    if (!existsSync(sources.gsap))
      errors.push("缺少 GSAP，可设置 EXPLAINER_GSAP_PATH 指向本地文件 " + sources.gsap);
    break;
  case "legacy":
    checkFiles(sources.legacy, ["scripts/validate_timeline.py"]);
    checkFiles(path.join(sources.legacy, "assets/remotion-project-base"), [
      "src/index.ts",
      "src/Root.tsx",
      "src/schema.ts",
      "src/Main.tsx",
      "src/components/Stage.tsx",
      "src/components/BaseVideo.tsx",
      "src/components/ReferenceGradeTalkingHeadStage.tsx",
      "src/components/SubtitleLayer.tsx",
      "src/components/SafeZone.tsx",
      "work/timeline.json",
      "work/制作规格.md",
    ]);
    if (errors.length)
      console.error("旧口播模板已停用，仅维护旧模板时设置 WINTER_VIDEO_CREATE_SKILL_ROOT。");
    break;
  default:
    throw new Error("未知检查项 " + mode);
}
if (errors.length) {
  console.error(errors.join("\n"));
  process.exitCode = 1;
} else console.log(`${mode} 检查通过 ${workspaceRoot}`);
