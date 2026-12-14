import {existsSync, readdirSync, rmdirSync, rmSync, statSync} from "node:fs";
import path from "node:path";
import {getProjectDir, listProjectDirs, projectsRoot} from "./lib.mjs";
import {
  assertSafeProjectDir,
  formatBytes,
  lifecycleFor,
  measureDirectory,
  projectIdFor,
  readProject,
  withLockedProject,
} from "./project-lifecycle.mjs";
import {checkDeliveries, deadline, deliveriesFor, isVideo} from "./deliveries.mjs";

const args = process.argv.slice(2);
const confirm = args.includes("--confirm");
const references = args.filter((arg) => arg !== "--confirm");
if (references.length > 1) throw new Error("一次最多指定一个项目");
const dirs = references.length ? [getProjectDir(references[0])] : listProjectDirs();
let count = 0,
  bytes = 0;
const now = Date.now();

function due(project) {
  const life = lifecycleFor(project);
  return (
    life.state === "delivered" &&
    !life.keep &&
    !!life.deleteAfter &&
    Date.parse(life.deleteAfter) <= now
  );
}

async function inspect(dir, p) {
  if (!due(p)) return;
  const id = projectIdFor(dir);
  assertSafeProjectDir(dir);
  if (p.projectId && p.projectId !== id) throw new Error("项目身份与目录不符");
  if (p.deliveryStatus && p.deliveryStatus !== "delivered") throw new Error("交付状态冲突");
  if (!confirm && existsSync(path.join(dir, ".lifecycle-lock")))
    throw new Error("当前项目已锁定");
  if (Date.parse(deadline(p)) > now) throw new Error("按最新交付计算尚未到期");
  if (!deliveriesFor(p).some(isVideo)) throw new Error("没有正式成片");
  if (
    readdirSync(dir, {withFileTypes: true}).some(
      (e) => e.isDirectory() && existsSync(path.join(dir, e.name, "project.json")),
    )
  )
    throw new Error("目录含其他工程登记");
  const before = statSync(dir);
  const failures = await checkDeliveries(p);
  if (failures.length)
    throw new Error(failures.map((f) => f.reason + " " + f.entry.path).join("\n"));
  const usage = measureDirectory(dir).exclusiveBytes;
  if (confirm) {
    assertSafeProjectDir(dir);
    const after = statSync(dir);
    if (
      before.dev !== after.dev ||
      before.ino !== after.ino ||
      JSON.stringify(p) !== JSON.stringify(readProject(dir))
    )
      throw new Error("校验期间项目已变化");
    rmSync(dir, {recursive: true, force: false});
    const parent = path.dirname(dir);
    if (parent !== projectsRoot && readdirSync(parent).length === 0) rmdirSync(parent);
  }
  count++;
  bytes += usage;
  console.log(confirm ? "已清理" : "可清理", id, formatBytes(usage));
}

for (const dir of dirs) {
  try {
    const project = readProject(dir);
    if (!due(project)) continue;
    if (confirm) await withLockedProject(dir, (p) => inspect(dir, p));
    else await inspect(dir, project);
  } catch (error) {
    console.warn("跳过", projectIdFor(dir), error.message);
    if (confirm) process.exitCode = 1;
  }
}
console.log(
  confirm ? "已清理" : "预览，未修改文件。通过校验",
  count,
  "个项目，共",
  formatBytes(bytes),
);
