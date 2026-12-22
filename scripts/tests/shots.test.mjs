import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {parseShots} from "../shots.mjs";
import {compileTiming} from "../timing.mjs";
import {shotTiming} from "../shot-timing.mjs";

test("离线镜头索引覆盖三份参考与采用版，编号唯一，观察点合法", () => {
  const catalog = readFileSync(new URL("../../docs/shot-library.md", import.meta.url), "utf8");
  const shots = parseShots(catalog);
  for (const group of "ABCW") assert.ok(shots.filter((s) => s.id[0] === group).length >= 3);
  const row = "| A01 | 对比 | 1–4 | 1 2 3 | 左 | 右 | 落 | 检 |";
  assert.throws(() => parseShots(row + "\n" + row), /重复/);
  for (const times of ["1 2 4", "1 3 2", "0 1 2", "1 1 2", "1 2", "1 x 3"])
    assert.throws(() => parseShots(row.replace("1 2 3", times)), /观察点/);
});

test("全片、幕、镜头三级时间在 30 和 60 fps 下只换算一次", () => {
  for (const fps of [30, 60]) {
    const data = compileTiming(
      {
        fps,
        totalFrames: fps * 10,
        cues: {act: fps, enter: fps * 3, exit: fps * 6},
        segments: [{words: [{word: "点", start: 4}]}],
      },
      {
        enterSound: {marker: "enter", sfx: "sweep", sfxOffsetFrames: -4},
        click: {word: "点", offsetFrames: -2, sfx: "click"},
        tail: {marker: "exit", offsetFrames: -1, sfx: "tail", sfxOffsetFrames: 2},
      },
    );
    const act = shotTiming(data, "act");
    const shot = shotTiming(data, "enter", "exit", act);
    assert.deepEqual(shot.sequence, {from: 2 * fps, durationInFrames: 3 * fps});
    assert.equal(shot.at("enter"), 0);
    assert.equal(shot.at("click"), fps - 2);
    assert.equal(shot.soundAt("click"), shot.at("click"));
    assert.equal(shot.soundAt("enterSound"), -4);
    assert.equal(shot.soundAt("tail"), shot.sequence.durationInFrames + 1);
    assert.equal(act.sequence.from + shot.sequence.from + shot.at("click"), data.cues.click.frame);
    assert.throws(() => shot.at("exit"), /不在镜头内/);
    assert.throws(() => shot.soundAt("enter"), /拟音/);
    assert.throws(() => shotTiming(data, 0, "exit", act), /父段/);
    assert.throws(() => shotTiming(data, "enter", 7 * fps, shot), /父段/);
    assert.throws(() => shotTiming(data, "enter", "enter"), /镜头为空/);
    assert.throws(() => shotTiming(data, "unknown"), /不存在/);
    assert.throws(() => shotTiming(data, "toString"), /不存在/);
    assert.throws(() => shotTiming(data, 0, 10 * fps + 1), /越界/);
  }
});
