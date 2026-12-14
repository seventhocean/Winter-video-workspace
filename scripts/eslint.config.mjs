import {config} from "@remotion/eslint-config-flat";

// 兼容旧片显式标出的首帧，保留建议，允许继续执行类型检查。
export default [...config, {rules: {"@remotion/from-0": "warn"}}];
