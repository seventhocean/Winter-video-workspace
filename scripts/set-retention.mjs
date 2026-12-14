import {getProjectDir} from "./lib.mjs";
import {lifecycleFor, withLockedProject, writeProject} from "./project-lifecycle.mjs";
import {deadline} from "./deliveries.mjs";

const [ref, policy] = process.argv.slice(2);
if (!ref || !policy) throw new Error("用法 npm run retention -- <日期/项目名> <天数|keep>");
const dir = getProjectDir(ref);
await withLockedProject(dir, (project) => {
  const current = lifecycleFor(project);
  const retentionDays = policy === "keep" ? current.retentionDays : Number(policy);
  if (!Number.isInteger(retentionDays) || retentionDays < 1 || retentionDays > 3650)
    throw new Error("保留天数必须是 1～3650 的整数，或使用 keep 永久保留");
  project.lifecycle = {...project.lifecycle, ...current, keep: policy === "keep", retentionDays};
  project.lifecycle.deleteAfter = deadline(project, {reset: true});
  writeProject(dir, project);
  console.log(
    "保留方式",
    policy === "keep" ? "永久" : retentionDays + " 天",
    "预计删除日",
    project.lifecycle.deleteAfter ?? "未安排",
  );
});
