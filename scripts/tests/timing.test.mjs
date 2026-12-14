import test from "node:test";
import assert from "node:assert/strict";
import {compileTiming, inspectSubtitles, subtitles} from "../timing.mjs";

const timeline = {
  fps: 30,
  totalFrames: 240,
  segments: [
    {
      id: "credits",
      words: [
        {word: "额度", start: 1.5, end: 2},
        {word: "额度", start: 3, end: 3.5},
      ],
    },
  ],
  captions: [{startMs: 1000, endMs: 2500, text: "查看额度"}],
  cues: {intro: 5},
};
test("同一词点生成动作和拟音，配音修改自动重算，旧版标记兼容", () => {
  const events = {
    credit: {
      segment: "credits",
      word: "额度",
      occurrence: 2,
      offsetFrames: -4,
      sfx: "click.wav",
      sfxOffsetFrames: 2,
    },
    extra: {marker: "intro", offsetFrames: 1},
  };
  const result = compileTiming(timeline, events);
  assert.equal(result.cues.credit.frame, 86);
  assert.equal(result.cues.credit.sfxFrame, 88);
  assert.equal(result.cues.extra.frame, 6);
  assert.match(subtitles(result), /00:00:01,000 --> 00:00:02,500/);
  const changed = structuredClone(timeline);
  changed.segments[0].words[1].start = 3.5;
  assert.equal(compileTiming(changed, events).cues.credit.sfxFrame, 103);
});
test("歧义、缺词、越界、字幕反向时拒绝生成", () => {
  assert.throws(() => compileTiming(timeline, {test: {word: "额度"}}), /重复/);
  assert.throws(() => compileTiming(timeline, {test: {word: "额度", occurrence: 0}}), /正整数/);
  assert.throws(() => compileTiming(timeline, {test: {word: "额度", occurrence: -1}}), /正整数/);
  assert.throws(() => compileTiming(timeline, {test: {word: "未知"}}), /未找到/);
  assert.throws(
    () => compileTiming(timeline, {test: {marker: "intro", offsetFrames: -10}}),
    /越界/,
  );
  assert.throws(
    () => compileTiming({...timeline, captions: [{text: "例", start: 2, end: 1}]}),
    /时长/,
  );
});
test("独立字幕区分格式错误、重叠和小屏提示", () => {
  const errors = [],
    warnings = [];
  const {count} = inspectSubtitles(
    "1\n00:00:00,000 --> 00:00:00,300\n短\n\n2\n00:00:00,200 --> 00:00:01,300\n" +
      "很".repeat(22) +
      "\n\n3\n00:00:01,350 --> 00:00:02,000\n越界\n\n4",
    1.5,
    errors,
    warnings,
  );
  assert.equal(count, 4);
  assert.equal(errors.length, 2);
  assert.equal(warnings.length, 3);
  const emptyErrors = [];
  assert.equal(inspectSubtitles("   \n\n", 1.5, emptyErrors, []).count, 0);
  assert.equal(emptyErrors.length, 1);
});
