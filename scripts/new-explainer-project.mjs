import {cpSync, existsSync, mkdirSync, writeFileSync} from "node:fs";
import path from "node:path";
import {sources, explainerFiles, explainerTemplate} from "./config.mjs";
import {initialize} from "./initialize.mjs";

initialize({template: "knowledge-explainer", templateSource: explainerTemplate}, (dir) => {
  const guide = path.join(
    sources.agent,
    "skills",
    "winter-video-agent",
    "references",
    "knowledge-explainer.md",
  );
  if (!existsSync(guide) || !existsSync(sources.gsap))
    throw new Error("知识讲解素材缺失，请运行 npm run check:explainer");
  mkdirSync(path.join(dir, "work"));
  for (const file of explainerFiles) {
    cpSync(
      path.join(explainerTemplate, file),
      path.join(dir, file === "scenes.json" ? "work" : "", file),
    );
  }
  cpSync(sources.gsap, path.join(dir, "gsap.min.js"));
  writeFileSync(
    path.join(dir, "work", "制作入口.md"),
    `# 长视频知识讲解\n\n按 [制作流程](${guide}) 填写旁白、词点和分镜，再运行 \`node build.mjs\`。\n`,
  );
});
