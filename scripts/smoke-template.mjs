import {randomUUID} from "node:crypto";
import {localDate} from "./config.mjs";
import {existsSync, rmSync} from "node:fs";
import path from "node:path";
import {spawnSync} from "node:child_process";
import {getDatedProjectDir, requireWinterVideoSkillRoot, workspaceRoot} from "./lib.mjs";

const slug = `project-base-smoke-${randomUUID()}`;
const date = localDate();
const projectId = `${date}/${slug}`;
const projectDir = getDatedProjectDir(date, slug);
const validator = path.join(requireWinterVideoSkillRoot(), "scripts", "validate_timeline.py");

const run = (command, args, cwd = workspaceRoot) => {
  const result = spawnSync(command, args, {cwd, stdio: "inherit"});
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(" ")} 执行失败`);
  }
};

let created = false;
try {
  run("node", ["scripts/new-project.mjs", slug, date]);
  created = true;
  // 停用底座保留的是草稿占位时间轴；这里只检查校验器和工程可运行性。
  // 真实制作的语义校验仍由对应 Skill 执行，不能把占位示例当成已验收分镜。
  run("python3", [validator, "--self-test"]);
  run("node", ["scripts/lint.mjs", projectId]);
  run("node", ["scripts/compositions.mjs", projectId]);
  run("node", ["scripts/still.mjs", projectId, "Main", "60", "smoke-landscape.png"]);
  run("node", ["scripts/still.mjs", projectId, "MainPortrait", "240", "smoke-portrait.png"]);
  run("node", ["scripts/still.mjs", projectId, "Main", "420", "smoke-semantic-landscape.png"]);
  run("node", ["scripts/still.mjs", projectId, "Main", "480", "smoke-semantic-signal.png"]);
  run("node", [
    "scripts/still.mjs",
    projectId,
    "MainPortrait",
    "600",
    "smoke-semantic-portrait.png",
  ]);

  for (const file of [
    "output/smoke-landscape.png",
    "output/smoke-portrait.png",
    "output/smoke-semantic-landscape.png",
    "output/smoke-semantic-signal.png",
    "output/smoke-semantic-portrait.png",
  ]) {
    if (!existsSync(path.join(projectDir, file))) {
      throw new Error(`冒烟测试缺少输出：${file}`);
    }
  }

  console.log("旧口播底座编译与静帧冒烟测试通过；不代表占位时间轴通过制作验收");
} finally {
  if (created && existsSync(projectDir)) {
    rmSync(projectDir, {recursive: true, force: true});
  }
}
