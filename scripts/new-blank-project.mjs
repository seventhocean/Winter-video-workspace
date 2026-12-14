import {mkdirSync} from "node:fs";
import path from "node:path";
import {initialize} from "./initialize.mjs";

initialize({}, (dir) => mkdirSync(path.join(dir, "src")));
console.log("已建立空工程，请按本期所选引擎编写入口文件。");
