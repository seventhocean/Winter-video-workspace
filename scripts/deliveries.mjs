import {existsSync, statSync} from "node:fs";
import path from "node:path";
import {addDays, assertExternalDelivery, hashFile, lifecycleFor} from "./project-lifecycle.mjs";

export const deliveriesFor = (p) => p.deliveries ?? (p.delivery ? [p.delivery] : []);

export function inferRole(file) {
  if (/\.(mp4|mov|m4v|webm|mkv)$/i.test(file)) return "video";
  if (/\.(srt|vtt|ass)$/i.test(file)) return "subtitle";
  if (/\.(png|webp|jpe?g)$/i.test(file)) return "cover";
  return "attachment";
}

export const isVideo = (d) =>
  (d.role ?? inferRole(d.path)) === "video" && inferRole(d.path) === "video";
export function latestDelivery(list) {
  let latest;
  for (const entry of list) {
    if (!Number.isFinite(Date.parse(entry.deliveredAt)))
      throw new Error("交付时间无效 " + entry.path);
    if (!latest || Date.parse(entry.deliveredAt) >= Date.parse(latest.deliveredAt))
      latest = entry;
  }
  return latest;
}

// 只有明确调整保留天数时才允许缩短期限。旧项目的偏早日期也按完整交付历史保护。
export function deadline(project, {reset = false} = {}) {
  const {state, keep, retentionDays, deleteAfter} = lifecycleFor(project);
  if (keep || state !== "delivered") return null;
  if (!Number.isInteger(retentionDays) || retentionDays < 1 || retentionDays > 3650)
    throw new Error("保留天数无效");
  const latest = latestDelivery([...deliveriesFor(project), ...(project.deliveryHistory ?? [])]);
  if (!latest) throw new Error("缺少交付记录");
  const date = addDays(latest.deliveredAt, retentionDays);
  if (!reset && deleteAfter) {
    if (!Number.isFinite(Date.parse(deleteAfter))) throw new Error("清理日期无效");
    if (Date.parse(deleteAfter) > Date.parse(date)) return deleteAfter;
  }
  return date;
}

export function recordDelivery(project, entry) {
  const list = deliveriesFor(project);
  const previous = list.find((d) => d.path === entry.path);
  if (previous) {
    if (previous.sha256 !== entry.sha256)
      throw new Error("此路径已登记其他版本，请换文件名 " + entry.path);
    if ((previous.role ?? inferRole(previous.path)) !== entry.role)
      throw new Error("此路径已登记其他用途");
    return false;
  }
  const current = lifecycleFor(project);
  const complete = isVideo(entry) || (current.state === "delivered" && list.some(isVideo));
  project.deliveries = [...list, entry];
  // 兼容单条交付字段，优先指向最近的正式成片。
  project.delivery = latestDelivery(project.deliveries.filter(isVideo)) ?? entry;
  project.deliveryStatus = complete ? "delivered" : "partial";
  project.lifecycle = {
    ...project.lifecycle,
    ...current,
    state: complete ? "delivered" : "active",
  };
  project.lifecycle.deleteAfter = deadline(project);
  return true;
}

export async function verifyDelivery(d) {
  if (!path.isAbsolute(d.path) || !/^[a-f0-9]{64}$/.test(d.sha256))
    throw new Error("登记路径或 SHA-256 无效");
  if (!existsSync(d.path)) throw new Error("原登记路径不存在");
  assertExternalDelivery(d.path);
  if (!statSync(d.path).isFile()) throw new Error("交付路径不是文件");
  if ((await hashFile(d.path)) !== d.sha256) throw new Error("SHA-256 不一致");
}

export async function checkDeliveries(project) {
  const list = deliveriesFor(project);
  if (!Array.isArray(list) || !list.length) throw new Error("缺少交付记录");
  const failures = [];
  for (const d of list) {
    try {
      await verifyDelivery(d);
    } catch (error) {
      failures.push({entry: d, reason: error.message});
    }
  }
  return failures;
}
