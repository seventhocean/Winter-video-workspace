// 输入统一为全片绝对帧。只有交给 Sequence 的 from 相对父段。
export function shotTiming(sync, start, end = sync.totalFrames, parent) {
  const {cues, totalFrames} = sync;
  const resolve = (point) => {
    const frame =
      typeof point === "string" ? Object.hasOwn(cues, point) && cues[point].frame : point;
    if (!Number.isSafeInteger(frame) || frame < 0 || frame > totalFrames)
      throw new Error("事件不存在或帧越界 " + point);
    return frame;
  };
  const first = resolve(start);
  const last = resolve(end);
  const base = parent?.startFrame ?? 0;
  if (last <= first || first < base || last > (parent?.endFrame ?? totalFrames))
    throw new Error("镜头为空、反向或超出父段");
  const at = (name) => {
    const frame = resolve(name);
    if (frame < first || frame >= last) throw new Error("动作不在镜头内 " + name);
    return frame - first;
  };
  const soundAt = (name) => {
    at(name);
    const cue = cues[name];
    if (
      !cue?.sfx ||
      !Number.isSafeInteger(cue.sfxFrame) ||
      cue.sfxFrame < 0 ||
      cue.sfxFrame >= totalFrames
    )
      throw new Error("拟音未定义或越界 " + name);
    // 预响可能早于切点。交给全片混音处理，不能强行截到 0。
    return cue.sfxFrame - first;
  };
  return {
    startFrame: first,
    endFrame: last,
    sequence: {from: first - base, durationInFrames: last - first},
    at,
    soundAt,
  };
}
