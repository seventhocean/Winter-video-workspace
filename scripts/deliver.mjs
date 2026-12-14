import {constants, copyFileSync, existsSync, mkdirSync, statSync} from "node:fs";
import path from "node:path";
import {getProjectDir} from "./lib.mjs";
import {
  assertExternalDelivery,
  hashFile,
  withLockedProject,
  writeProject,
} from "./project-lifecycle.mjs";
import {inferRole, recordDelivery, verifyDelivery} from "./deliveries.mjs";

const args = process.argv.slice(2);
const flags = args.filter((arg) => arg.startsWith("--"));
const [ref, sourceArg, dest, name, ...extra] = args.filter((arg) => !arg.startsWith("--"));
if (
  !sourceArg ||
  !dest ||
  extra.length ||
  flags.length > 1 ||
  flags.some((flag) => !/^--role=(video|subtitle|cover|attachment|history)$/.test(flag))
) {
  throw new Error(
    "用法 npm run deliver -- <项目> <输出文件> <交付目录> [文件名] [--role=video|subtitle|cover|attachment|history]",
  );
}
const dir = getProjectDir(ref);
const source = path.resolve(dir, sourceArg);
if (!statSync(source).isFile()) throw new Error("交付源必须是文件");
const filename = name ?? path.basename(source);
if (!filename || filename.includes("/") || [".", ".."].includes(filename))
  throw new Error("交付名称只能是文件名");
const target = path.resolve(dest, filename);
assertExternalDelivery(target);
const role = flags[0]?.slice("--role=".length) ?? inferRole(target);
if (role === "video" && (inferRole(source) !== "video" || inferRole(target) !== "video"))
  throw new Error("正式成片需要视频文件名");

await withLockedProject(dir, async (project) => {
  const sha256 = await hashFile(source);
  const entry = {
    source: path.relative(dir, source),
    path: target,
    sha256,
    role,
    deliveredAt: new Date().toISOString(),
  };
  const changed = recordDelivery(project, entry);
  if (existsSync(target)) {
    if (!statSync(target).isFile() || (await hashFile(target)) !== sha256)
      throw new Error("目标位置已存在不同内容的同名文件，拒绝覆盖 " + target);
  } else {
    mkdirSync(path.dirname(target), {recursive: true});
    assertExternalDelivery(target);
    copyFileSync(source, target, constants.COPYFILE_EXCL);
  }
  await verifyDelivery(entry);
  if (changed) writeProject(dir, project);
  console.log(changed ? "已登记交付" : "重复交付，保留原记录和期限", role, target);
  console.log("SHA-256", sha256);
  console.log(
    "项目状态",
    project.lifecycle?.state,
    "预计删除日",
    project.lifecycle?.deleteAfter ?? "未安排",
  );
});
