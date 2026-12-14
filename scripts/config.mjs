import path from "node:path";
import {fileURLToPath} from "node:url";

export const workspaceRoot = path.resolve(fileURLToPath(new URL("../", import.meta.url)));
const projectRoot = path.dirname(workspaceRoot);
const location = (key, ...parts) =>
  path.resolve(process.env[key] || path.join(projectRoot, ...parts));

export const sources = {
  legacy: location(
    "WINTER_VIDEO_CREATE_SKILL_ROOT",
    "Winter-private-skill",
    "winter-video-create",
  ),
  shotcraft: location("SHOTCRAFT_SKILL_ROOT", "Winter-third-party-skill", "video-shotcraft"),
  voice: location("WINTER_VOICE_SKILL_ROOT", "Winter-private-skill", "winter-voice-dubbing"),
  threeui: location("THREEUI_ROOT", "winter-video-references", "threeui"),
  agent: location("WINTER_VIDEO_AGENT_ROOT", "winter-video-agent"),
  gsap: location(
    "EXPLAINER_GSAP_PATH",
    "winter-video-references",
    "video-talkcraft",
    "demos",
    "_lib",
    "gsap.min.js",
  ),
};
export const explainerTemplate = path.join(sources.agent, "workflows", "knowledge-explainer");
export const explainerFiles = ["build.mjs", "scenes.css", "motion.js", "scenes.json"];
export const defaultFormat = Object.freeze({width: 1920, height: 1080, fps: 30});
export const defaultRetentionDays = 30;
export const localDate = (date = new Date()) =>
  new Intl.DateTimeFormat("sv-SE", {timeZone: "Asia/Shanghai"}).format(date);
