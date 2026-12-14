// 统一使用全片绝对帧，字幕结束帧不含在显示区间内。
function frameOf(item, edge, fps) {
  const ms = item[edge + "Ms"];
  if (Number.isFinite(ms)) return Math.round((ms * fps) / 1000);
  if (Number.isFinite(item[edge])) return Math.round(item[edge] * fps);
  return item[edge + "Frame"];
}

function matchWord(timeline, spec) {
  const segments = Object.values(timeline.segments ?? {}).filter(
    (s) => !spec.segment || s.id === spec.segment,
  );
  const matches = segments.flatMap((s) => (s.words ?? []).filter((w) => w.word === spec.word));
  if (matches.length > 1 && spec.occurrence === undefined)
    throw new Error("词点重复，请指定 segment 或从 1 起的 occurrence " + spec.word);
  const occurrence = spec.occurrence ?? 1;
  if (!Number.isInteger(occurrence) || occurrence < 1) throw new Error("occurrence 必须是正整数");
  const word = matches[occurrence - 1];
  if (!word) throw new Error("未找到词点 " + spec.word);
  const edge = spec.edge ?? "start";
  if (!["start", "end"].includes(edge)) throw new Error("词点边界必须为 start 或 end");
  return frameOf(word, edge, timeline.fps);
}

export function compileTiming(timeline, events = {}) {
  const {fps, totalFrames} = timeline;
  if (!Number.isFinite(fps) || fps <= 0 || !Number.isSafeInteger(totalFrames) || totalFrames <= 0)
    throw new Error("时间轴缺少有效的 fps 或 totalFrames");
  const checkFrame = (frame, label) => {
    if (!Number.isSafeInteger(frame) || frame < 0 || frame >= totalFrames)
      throw new Error("帧越界或缺失 " + label);
    return frame;
  };
  const cues = Object.fromEntries(
    Object.entries(timeline.cues ?? {}).map(([name, f]) => [name, {frame: checkFrame(f, name)}]),
  );
  for (const [name, spec] of Object.entries(events)) {
    if (
      !name ||
      !spec ||
      !!spec.word === !!spec.marker ||
      !Number.isSafeInteger(spec.offsetFrames ?? 0) ||
      !Number.isSafeInteger(spec.sfxOffsetFrames ?? 0)
    )
      throw new Error("事件需要一个词点或标记和整数帧偏移 " + name);
    const anchor = spec.marker ? timeline.cues?.[spec.marker] : matchWord(timeline, spec);
    if (!Number.isSafeInteger(anchor) || anchor < 0 || anchor > totalFrames)
      throw new Error("事件锚点无效 " + name);
    const frame = checkFrame(anchor + (spec.offsetFrames ?? 0), name);
    const cue = {frame, anchorFrame: anchor};
    if (spec.sfx) {
      cue.sfx = spec.sfx;
      cue.sfxFrame = checkFrame(frame + (spec.sfxOffsetFrames ?? 0), name + " 拟音");
    }
    if (Object.hasOwn(cues, name)) throw new Error("事件名称与原标记重复 " + name);
    Object.defineProperty(cues, name, {value: cue, enumerable: true});
  }
  if (!Object.keys(cues).length)
    throw new Error("请在 work/events.json 定义事件，或提供已有 cues 的时间轴");
  const captions = (timeline.captions ?? []).map((c, i) => {
    const startFrame = checkFrame(frameOf(c, "start", fps), "字幕 " + (i + 1));
    const endFrame = frameOf(c, "end", fps);
    if (
      !Number.isSafeInteger(endFrame) ||
      endFrame <= startFrame ||
      endFrame > totalFrames ||
      !c.text?.trim()
    )
      throw new Error("字幕内容或时长无效 " + (i + 1));
    return {text: c.text, startFrame, endFrame};
  });
  return {fps, totalFrames, cues, captions};
}

export function subtitles({fps, captions}) {
  const clock = (frame) =>
    new Date(Math.round((frame * 1000) / fps)).toISOString().slice(11, 23).replace(".", ",");
  return captions
    .map((c, i) => `${i + 1}\n${clock(c.startFrame)} --> ${clock(c.endFrame)}\n${c.text}\n`)
    .join("\n");
}

export function inspectSubtitles(srt, duration, errors, warnings) {
  const normalized = srt.replaceAll("\r", "").trim();
  if (!normalized) {
    errors.push("字幕文件为空");
    return {count: 0, tailSeconds: duration};
  }
  const blocks = normalized.split(/\n[ \t]*\n+/);
  const seconds = (stamp) => {
    const m = stamp.match(/^(\d{2,}):([0-5]\d):([0-5]\d)[,.](\d{3})$/);
    return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number(m[4]) / 1000 : NaN;
  };
  let prev = 0;
  for (const [index, block] of blocks.entries()) {
    const lines = block.split("\n");
    if (/^\d+$/.test(lines[0])) lines.shift();
    const timingLine = lines.shift() ?? "";
    const parts = timingLine.split(/\s+-->\s+/);
    const [start, end] = parts.length === 2 ? parts.map(seconds) : [NaN, NaN];
    const tag = `字幕 ${index + 1}`;
    if (
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      end <= start ||
      !lines.join("").trim() ||
      end > duration + 0.05
    ) {
      errors.push(tag + " 时间码、内容或范围无效");
      continue;
    }
    if (start < prev) warnings.push(tag + " 与前条重叠");
    if (end - start < 0.5) warnings.push(tag + " 停留不足 0.5 秒");
    // 中英文按全角等效长度估计，不能替代真机检查。
    if (
      lines.length > 2 ||
      lines.some(
        (line) => [...line].reduce((n, c) => n + (c.codePointAt(0) < 128 ? 0.55 : 1), 0) > 20,
      )
    )
      warnings.push(tag + " 小屏行宽需复核");
    prev = end;
  }
  return {count: blocks.length, tailSeconds: duration - prev};
}
