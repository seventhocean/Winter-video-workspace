import {existsSync, mkdirSync, mkdtempSync, renameSync, rmSync} from "node:fs";
import path from "node:path";
import {defaultFormat, defaultRetentionDays, localDate} from "./config.mjs";
import {getDatedProjectDir, requireProjectDate, requireSlug, workspaceRoot} from "./lib.mjs";
import {writeProject} from "./project-lifecycle.mjs";

// 初始化只管理目录和登记。每种模板的适配留在对应命令，全部准备成功后才公开工程。
export function initialize(metadata, prepare) {
  const slug = requireSlug(process.argv[2]);
  const created = requireProjectDate(process.argv[3] ?? localDate());
  const projectId = created + "/" + slug;
  const target = getDatedProjectDir(created, slug);
  const parent = path.dirname(target);
  if (existsSync(target)) throw new Error("项目已经存在 " + target);
  if (existsSync(path.join(parent, "project.json")))
    throw new Error("日期目录已是旧工程 " + parent);
  mkdirSync(parent, {recursive: true});
  const staging = mkdtempSync(path.join(parent, ".init-"));
  const project = {
    slug,
    created,
    projectId,
    workspace: workspaceRoot,
    format: defaultFormat,
    sourcePolicy: "link-only",
    dependencyPolicy: "workspace-shared",
    deliveryStatus: "draft",
    lifecycle: {
      state: "active",
      retentionDays: defaultRetentionDays,
      keep: false,
      deleteAfter: null,
    },
    ...metadata,
  };
  try {
    prepare(staging, project);
    for (const subdir of ["public", "work", "output"])
      mkdirSync(path.join(staging, subdir), {recursive: true});
    writeProject(staging, project);
    if (existsSync(target)) throw new Error("项目已经存在 " + target);
    renameSync(staging, target);
  } finally {
    rmSync(staging, {recursive: true, force: true});
  }
  console.log("已创建项目", target);
  return projectId;
}
