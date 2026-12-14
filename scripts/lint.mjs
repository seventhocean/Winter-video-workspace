import {existsSync} from "node:fs";
import path from "node:path";
import {getProjectDir, run, workspaceRoot} from "./lib.mjs";

const projectDir = getProjectDir(process.argv[2]);
const eslintBin = path.join(workspaceRoot, "node_modules", ".bin", "eslint");
const tscBin = path.join(workspaceRoot, "node_modules", ".bin", "tsc");

const local = ["js", "mjs", "cjs"].some((ext) =>
  existsSync(path.join(projectDir, "eslint.config." + ext)),
);
const args = local ? [] : ["--config", path.join(workspaceRoot, "scripts/eslint.config.mjs")];
run(eslintBin, [...args, "src"], {cwd: projectDir});
run(tscBin, ["-p", "tsconfig.json", "--noEmit"], {cwd: projectDir});
