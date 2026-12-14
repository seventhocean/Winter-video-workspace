import {
  existsSync,
  lstatSync,
  readFileSync,
  readdirSync,
  realpathSync,
  mkdirSync,
  renameSync,
  rmSync,
  rmdirSync,
  writeFileSync,
} from "node:fs";
import {createHash, randomUUID} from "node:crypto";
import {createReadStream} from "node:fs";
import path from "node:path";
import {projectsRoot, workspaceRoot} from "./lib.mjs";

import {defaultRetentionDays} from "./config.mjs";
export {defaultRetentionDays};

export const readProject = (projectDir) => {
  const projectPath = path.join(projectDir, "project.json");
  if (!existsSync(projectPath)) return null;
  return JSON.parse(readFileSync(projectPath, "utf8"));
};

export const writeProject = (projectDir, project) => {
  const temp = path.join(projectDir, ".project-" + randomUUID() + ".tmp");
  try {
    writeFileSync(temp, JSON.stringify(project, null, 2) + "\n", {flag: "wx"});
    renameSync(temp, path.join(projectDir, "project.json"));
  } finally {
    rmSync(temp, {force: true});
  }
};

export const addDays = (iso, days) =>
  new Date(new Date(iso).getTime() + days * 24 * 60 * 60 * 1000).toISOString();

export const lifecycleFor = (project) => ({
  state:
    project?.lifecycle?.state ??
    (project?.deliveryStatus === "delivered" ? "delivered" : "active"),
  retentionDays: Number(project?.lifecycle?.retentionDays ?? defaultRetentionDays),
  keep: project?.lifecycle?.keep === true,
  deleteAfter: project?.lifecycle?.deleteAfter ?? null,
});

export const measureDirectory = (directory) => {
  let visibleBytes = 0;
  let hardlinkedBytes = 0;
  let exclusiveBytes = 0;

  const visit = (current) => {
    for (const entry of readdirSync(current, {withFileTypes: true})) {
      const target = path.join(current, entry.name);
      if (entry.isSymbolicLink()) continue;
      if (entry.isDirectory()) {
        visit(target);
        continue;
      }
      if (!entry.isFile()) continue;
      const stats = lstatSync(target);
      visibleBytes += stats.size;
      if (stats.nlink > 1) hardlinkedBytes += stats.size;
      else exclusiveBytes += stats.size;
    }
  };

  visit(directory);
  return {visibleBytes, hardlinkedBytes, exclusiveBytes};
};

export const formatBytes = (bytes) => {
  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(value >= 10 || unit === 0 ? 0 : 1)} ${units[unit]}`;
};

export const projectIdFor = (projectDir) => path.relative(projectsRoot, projectDir);

export const hashFile = async (file) => {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest("hex");
};

export const assertExternalDelivery = (file) => {
  const root = realpathSync(workspaceRoot);
  // 在创建目录前先解析最近存在的祖先，阻止交付路径通过链接落回工作区。
  let ancestor = path.resolve(file);
  while (!lstatSync(ancestor, {throwIfNoEntry: false})) ancestor = path.dirname(ancestor);
  const physical = path.resolve(
    realpathSync(ancestor),
    path.relative(ancestor, path.resolve(file)),
  );
  for (const candidate of [path.resolve(file), physical]) {
    const relative = path.relative(root, candidate);
    if (
      relative !== ".." &&
      !relative.startsWith(".." + path.sep) &&
      !path.isAbsolute(relative)
    ) {
      throw new Error("正式交付必须位于工作区之外 " + file);
    }
  }
};

export function assertSafeProjectDir(projectDir) {
  const parts = projectIdFor(projectDir).split(path.sep);
  if (
    !parts.every((name) => /^[a-z0-9][a-z0-9-]*$/.test(name)) ||
    !(parts.length === 1 || (parts.length === 2 && /^\d{4}-\d{2}-\d{2}$/.test(parts[0])))
  ) {
    throw new Error("拒绝处理项目边界之外的路径 " + projectDir);
  }
  if (parts.length === 2 && existsSync(path.join(path.dirname(projectDir), "project.json")))
    throw new Error("项目嵌套在旧工程内 " + projectDir);
  const expected = path.join(realpathSync(workspaceRoot), "projects", ...parts);
  if (
    realpathSync(projectDir) !== expected ||
    !lstatSync(path.join(projectDir, "project.json")).isFile()
  ) {
    throw new Error("拒绝处理符号链接或未登记项目 " + projectDir);
  }
}

// 交付、保留策略变更和确认清理互斥。进程中断留下的锁需核实后手工移除。
export async function withLockedProject(dir, action) {
  assertSafeProjectDir(dir);
  const lock = path.join(dir, ".lifecycle-lock");
  try {
    mkdirSync(lock);
  } catch (error) {
    if (error?.code === "EEXIST")
      throw new Error("项目当前已锁定，请确认无并发交付或清理后再处理 " + lock);
    throw error;
  }
  try {
    const project = readProject(dir);
    if (!project || (project.projectId && project.projectId !== projectIdFor(dir)))
      throw new Error("工程登记与目录不一致 " + dir);
    return await action(project);
  } finally {
    if (existsSync(lock)) rmdirSync(lock);
  }
}
