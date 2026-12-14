import {cpSync, existsSync, readFileSync, writeFileSync} from "node:fs";
import path from "node:path";
import {requireWinterVideoSkillRoot} from "./lib.mjs";
import {initialize} from "./initialize.mjs";

const template = path.join(requireWinterVideoSkillRoot(), "assets", "remotion-project-base");
// 旧口播模板保留自身画幅及入口。
const projectId = initialize(
  {
    template: "winter-video-create/remotion-project-base",
    templateSource: template,
    format: undefined,
  },
  (dir, project) => {
    if (!existsSync(path.join(template, "src", "Root.tsx")))
      throw new Error("旧口播底座不完整 " + template);
    cpSync(template, dir, {
      recursive: true,
      filter: (file) => path.basename(file) !== "node_modules",
    });
    const file = path.join(dir, "work", "制作规格.md");
    const spec = readFileSync(file, "utf8")
      .replaceAll("{{PROJECT_SLUG}}", project.slug)
      .replaceAll("{{CREATED_DATE}}", project.created);
    writeFileSync(file, spec);
  },
);
console.log(`下一步 npm run link-asset -- ${projectId} /绝对路径/口播.mov source.mov`);
