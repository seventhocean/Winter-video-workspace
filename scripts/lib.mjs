import {randomUUID} from "node:crypto";
import {
  existsSync,
  readdirSync,
  realpathSync,
  mkdirSync,
  renameSync,
  writeFileSync,
  rmSync,
} from "node:fs";
import {workspaceRoot, sources} from "./config.mjs";
import path from "node:path";
import {spawnSync} from "node:child_process";

export {workspaceRoot};
export const projectsRoot = path.join(workspaceRoot, "projects");
export const requireWinterVideoSkillRoot = () => {
  if (!existsSync(path.join(sources.legacy, "assets", "remotion-project-base"))) {
    throw new Error(
      "旧口播底座未提供。仅维护旧模板时设置 WINTER_VIDEO_CREATE_SKILL_ROOT。新工程可用 npm run new:blank",
    );
  }
  return sources.legacy;
};

export const requireSlug = (value) => {
  if (!value || !/^[a-z0-9][a-z0-9-]*$/.test(value)) {
    throw new Error("项目名必须使用小写字母、数字和连字符，例如 2026-07-28-ai-video");
  }
  return value;
};

export const requireProjectDate = (value) => {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error("项目日期必须使用 YYYY-MM-DD，例如 2026-08-13");
  }

  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    throw new Error(`项目日期无效：${value}`);
  }
  return value;
};

export function getDatedProjectDir(date, slug) {
  const dir = path.join(projectsRoot, requireProjectDate(date), requireSlug(slug));
  for (const entry of [projectsRoot, path.dirname(dir), dir]) {
    if (
      existsSync(entry) &&
      realpathSync(entry) !==
        path.resolve(realpathSync(workspaceRoot), path.relative(workspaceRoot, entry))
    ) {
      throw new Error("拒绝使用链接到其他位置的工程目录 " + entry);
    }
  }
  return dir;
}

export const listProjectDirs = () => {
  if (!existsSync(projectsRoot)) return [];

  const projects = [];
  for (const entry of readdirSync(projectsRoot, {withFileTypes: true})) {
    if (!entry.isDirectory() || entry.name.startsWith(".init-")) continue;
    const entryDir = path.join(projectsRoot, entry.name);

    // 兼容日期分层启用前的 projects/<项目名>/ 旧工程，包括早期未写 project.json 的工程。
    if (!/^\d{4}-\d{2}-\d{2}$/.test(entry.name)) {
      projects.push(entryDir);
      continue;
    }

    // 极少数旧工程可能恰好只用日期命名，优先按工程识别。
    if (existsSync(path.join(entryDir, "project.json"))) {
      projects.push(entryDir);
      continue;
    }

    for (const child of readdirSync(entryDir, {withFileTypes: true})) {
      if (!child.isDirectory() || child.name.startsWith(".init-")) continue;
      projects.push(path.join(entryDir, child.name));
    }
  }
  return projects.sort();
};

export const getProjectDir = (reference) => {
  if (!reference) {
    throw new Error("缺少项目名；可使用 <项目名> 或 <YYYY-MM-DD>/<项目名>");
  }

  const parts = reference.split("/");
  if (parts.length === 2) {
    const projectDir = getDatedProjectDir(parts[0], parts[1]);
    if (!existsSync(projectDir)) {
      throw new Error(`项目不存在：${projectDir}`);
    }
    return projectDir;
  }
  if (parts.length !== 1) {
    throw new Error(`项目标识无效：${reference}`);
  }

  const slug = requireSlug(reference);
  const matches = listProjectDirs().filter((projectDir) => path.basename(projectDir) === slug);
  if (matches.length === 0) {
    throw new Error(`项目不存在：${slug}`);
  }
  if (matches.length > 1) {
    const choices = matches
      .map((projectDir) => path.relative(projectsRoot, projectDir))
      .join("、");
    throw new Error(`存在多个同名项目，请使用完整标识：${choices}`);
  }
  return matches[0];
};

export const remotionBin = path.join(workspaceRoot, "node_modules", ".bin", "remotion");

export const publicDirArg = (projectDir) => `--public-dir=${path.join(projectDir, "public")}`;

export const run = (command, args, options = {}) => {
  const result = spawnSync(command, args, {
    stdio: "inherit",
    ...options,
  });
  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
};

// 仅写本期可再生文件，避免跟随现存链接覆盖原素材。
export function writeWorkFile(dir, subdir, name, content) {
  const work = path.join(dir, "work");
  const folder = path.join(work, subdir);
  for (const entry of [work, folder]) {
    if (!existsSync(entry)) mkdirSync(entry);
    if (realpathSync(entry) !== path.join(realpathSync(dir), path.relative(dir, entry)))
      throw new Error("输出目录不能指向工程外 " + entry);
  }
  const temp = path.join(folder, "." + randomUUID() + ".tmp");
  try {
    writeFileSync(temp, content, {flag: "wx"});
    renameSync(temp, path.join(folder, name));
  } finally {
    rmSync(temp, {force: true});
  }
}
