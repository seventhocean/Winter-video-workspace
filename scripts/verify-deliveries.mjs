import path from "node:path";
import {getProjectDir, listProjectDirs} from "./lib.mjs";
import {
  checkDeliveries,
  deliveriesFor,
  isVideo,
  latestDelivery,
  verifyDelivery,
} from "./deliveries.mjs";
import {
  hashFile,
  projectIdFor,
  readProject,
  withLockedProject,
  writeProject,
} from "./project-lifecycle.mjs";

const [ref, mode, from, to, ...rest] = process.argv.slice(2);
if (mode === "--relocate") {
  if (!from || !to || rest.length)
    throw new Error("用法 npm run verify -- <项目> --relocate <原登记路径> <新路径>");
  const dir = getProjectDir(ref);
  await withLockedProject(dir, async (p) => {
    const list = deliveriesFor(p);
    const entry = list.find((d) => d.path === path.resolve(from));
    const target = path.resolve(to);
    if (!entry || entry.path === target) throw new Error("请提供已登记路径和不同的新路径");
    const moved = {...entry, path: target};
    if (isVideo(entry) !== isVideo(moved)) throw new Error("迁移不能改变成片类型");
    await verifyDelivery(moved);
    const other = list.find((d) => d.path === target);
    if (other && (other.sha256 !== entry.sha256 || isVideo(other) !== isVideo(entry)))
      throw new Error("目标与原记录冲突");
    p.deliveryHistory = [
      ...(p.deliveryHistory ?? []),
      {...entry, movedTo: target, movedAt: new Date().toISOString()},
    ];
    p.deliveries = list.flatMap((d) => (d !== entry ? [d] : other ? [] : [moved]));
    if (p.delivery?.path === entry.path) p.delivery = other ?? moved;
    writeProject(dir, p);
    console.log("已核对 SHA-256 并迁移登记，原记录已存档。文件未移动。");
  });
} else if (mode === "--retire") {
  const reason = [to, ...rest].filter(Boolean).join(" ").trim();
  if (!from) throw new Error("用法 npm run verify -- <项目> --retire <已登记路径> [原因]");
  const dir = getProjectDir(ref);
  await withLockedProject(dir, async (p) => {
    const list = deliveriesFor(p);
    const target = path.resolve(from);
    const entry = list.find((d) => d.path === target);
    if (!entry) throw new Error("未找到已登记交付路径 " + from);
    const remaining = list.filter((d) => d !== entry);
    if (isVideo(entry) && !remaining.some(isVideo))
      throw new Error("不能作废唯一正式成片，请先交付新版或使用 --relocate");
    p.deliveryHistory = [
      ...(p.deliveryHistory ?? []),
      {...entry, retiredAt: new Date().toISOString(), ...(reason ? {reason} : {})},
    ];
    p.deliveries = remaining;
    const primary = latestDelivery(remaining.filter(isVideo)) ?? latestDelivery(remaining);
    if (primary) p.delivery = primary;
    else {
      delete p.delivery;
      p.deliveryStatus = "draft";
    }
    writeProject(dir, p);
    console.log("已将废弃交付记录归档至 deliveryHistory（原文件未改动）。", target);
  });
} else if (mode) {
  throw new Error(
    "用法 npm run verify -- [项目] [--relocate <原登记路径> <新路径> | --retire <已登记路径> [原因]]",
  );
} else {
  let total = 0,
    bad = 0;
  for (const dir of ref ? [getProjectDir(ref)] : listProjectDirs()) {
    const p = readProject(dir);
    if (!p || !deliveriesFor(p).length) {
      if (ref || p?.lifecycle?.state === "delivered") {
        console.error(projectIdFor(dir), "没有可核验的交付记录");
        process.exitCode = 1;
      }
      continue;
    }
    const list = deliveriesFor(p);
    const failures = await checkDeliveries(p);
    total += list.length;
    bad += failures.length;
    for (const {entry, reason} of failures) {
      const duplicate = list.find(
        (d) => d.sha256 === entry.sha256 && !failures.some((f) => f.entry === d),
      );
      const src = entry.source && path.resolve(dir, entry.source);
      const intact = src && (await hashFile(src).catch(() => null)) === entry.sha256;
      console.warn(
        projectIdFor(dir),
        reason,
        entry.path,
        intact ? "源文件哈希一致" : "源文件待核对",
        duplicate ? "另有有效副本 " + duplicate.path : "",
      );
    }
  }
  console.log(`共 ${total} 条交付记录，通过 ${total - bad} 条，异常 ${bad} 条`);
  if (bad) process.exitCode = 1;
}
