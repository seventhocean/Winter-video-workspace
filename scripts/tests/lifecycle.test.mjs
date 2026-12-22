import test from "node:test";
import assert from "node:assert/strict";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import {tmpdir} from "node:os";
import path from "node:path";
import {spawnSync} from "node:child_process";
import {localDate, defaultFormat, workspaceRoot} from "../config.mjs";
import {deadline, recordDelivery} from "../deliveries.mjs";

function fixture(t) {
  // 独立脚本副本保证确认清理只能看到合成测试数据。
  const base = mkdtempSync(path.join(tmpdir(), "winter-lifecycle-"));
  t.after(() => rmSync(base, {recursive: true, force: true}));
  const root = path.join(base, "test-workspace"),
    edit = path.join(base, "edit");
  cpSync(path.join(workspaceRoot, "scripts"), path.join(root, "scripts"), {recursive: true});
  const id = "2026-01-01/fixture",
    dir = path.join(root, "projects", id);
  function run(script, ...args) {
    const r = spawnSync(process.execPath, ["scripts/" + script + ".mjs", ...args], {
      cwd: root,
      encoding: "utf8",
    });
    return {code: r.status, log: r.stdout + r.stderr};
  }
  function ok(...args) {
    const r = run(...args);
    assert.equal(r.code, 0, r.log);
    return r.log;
  }
  ok("new-blank-project", "fixture", "2026-01-01");
  const file = path.join(dir, "project.json");
  const read = () => JSON.parse(readFileSync(file, "utf8"));
  const write = (p) => writeFileSync(file, JSON.stringify(p));
  const expire = () => {
    const p = read();
    p.lifecycle.deleteAfter = "2020-02-01T00:00:00Z";
    for (const d of [...p.deliveries, p.delivery]) d.deliveredAt = "2020-01-01T00:00:00Z";
    write(p);
  };
  for (const name of ["final.mp4", "cover.png", "old.mp4", "titles.srt"])
    writeFileSync(path.join(dir, name), name);
  return {base, dir, root, id, edit, run, ok, read, write, expire};
}

test("默认规格、上海日期及重名保护", (t) => {
  const {run, read} = fixture(t);
  assert.deepEqual(read().format, defaultFormat);
  assert.equal(localDate(new Date("2026-12-12T17:00:00Z")), "2026-12-13");
  assert.notEqual(run("new-blank-project", "fixture", "2026-01-01").code, 0);
});
test("只交付封面、字幕或历史版不会启动清理，成片交付后补交封面保留主文件", (t) => {
  const {read, ok, id, edit} = fixture(t);
  for (const file of ["cover.png", "titles.srt"]) ok("deliver", id, file, edit);
  ok("deliver", id, "old.mp4", edit, "--role=history");
  assert.equal(read().lifecycle.state, "active");
  assert.equal(read().lifecycle.deleteAfter, null);
  ok("deliver", id, "final.mp4", edit);
  ok("deliver", id, "cover.png", edit, "new.png");
  const before = read();
  assert.equal(before.delivery.source, "final.mp4");
  assert.equal(before.lifecycle.state, "delivered");
  ok("deliver", id, "old.mp4", edit, "--role=history");
  assert.deepEqual(read(), before);
});
test("重放旧成片不回退删除日，调整天数锚定最近的有效交付", () => {
  const entry = {
    path: "/test/v2.mp4",
    sha256: "a",
    role: "video",
    deliveredAt: "2026-11-12T17:29:25Z",
  };
  const latest = {...entry, path: "/test/v9.mp4", deliveredAt: "2026-11-18T11:58:46Z"};
  const p = {
    delivery: latest,
    deliveries: [entry, latest],
    lifecycle: {state: "delivered", retentionDays: 30},
  };
  const before = structuredClone(p);
  assert.equal(recordDelivery(p, entry), false);
  assert.deepEqual(p, before);
  assert.equal(deadline(p), "2026-12-18T11:58:46.000Z");
  p.lifecycle.retentionDays = 7;
  assert.equal(deadline(p, {reset: true}), "2026-11-25T11:58:46.000Z");
});
test("预览与确认都跳过丢失、哈希变化和内部链接；恢复后只删除测试工程", (t) => {
  const {ok, run, id, dir, edit, expire} = fixture(t);
  ok("deliver", id, "final.mp4", edit);
  ok("deliver", id, "titles.srt", edit);
  expire();
  const dest = path.join(edit, "titles.srt");
  rmSync(dest);
  for (const kind of ["missing", "changed", "symlink"]) {
    if (kind === "changed") writeFileSync(dest, "changed");
    if (kind === "symlink") {
      rmSync(dest);
      symlinkSync(path.join(dir, "titles.srt"), dest);
    }
    assert.match(ok("cleanup-projects", id), /通过校验 0/);
    assert.notEqual(run("cleanup-projects", id, "--confirm").code, 0);
    assert.ok(existsSync(dir));
  }
  rmSync(dest);
  writeFileSync(dest, "titles.srt");
  assert.match(ok("cleanup-projects"), /通过校验 1/);
  assert.ok(existsSync(dir));
  ok("cleanup-projects", id, "--confirm");
  assert.ok(!existsSync(dir));
  assert.ok(existsSync(dest));
});
test("保留、旧期限偏早、并发锁均保护项目", (t) => {
  const {id, ok, read, write, expire, dir, edit} = fixture(t);
  ok("deliver", id, "final.mp4", edit);
  const p = read();
  p.lifecycle.deleteAfter = "2020-01-01T00:00:00Z";
  write(p);
  assert.match(ok("cleanup-projects"), /尚未到期/);
  expire();
  ok("set-retention", id, "keep");
  assert.match(ok("cleanup-projects"), /通过校验 0/);
  ok("set-retention", id, "7");
  assert.equal(read().lifecycle.deleteAfter, "2020-01-08T00:00:00.000Z");
  mkdirSync(path.join(dir, ".lifecycle-lock"));
  assert.match(ok("cleanup-projects"), /锁定/);
});
test("改名需要同哈希，保留旧路径和期限", (t) => {
  const {ok, run, id, read, edit} = fixture(t);
  ok("deliver", id, "final.mp4", edit);
  const original = read(),
    from = original.delivery.path,
    to = path.join(edit, "renamed.mp4");
  writeFileSync(to, "other");
  assert.notEqual(run("verify-deliveries", id, "--relocate", from, to).code, 0);
  assert.deepEqual(read(), original);
  renameSync(from, to);
  ok("verify-deliveries", id, "--relocate", from, to);
  assert.equal(read().delivery.path, to);
  assert.equal(read().deliveryHistory[0].path, from);
  assert.deepEqual(read().lifecycle, original.lifecycle);
  ok("verify-deliveries");
});
test("工作区内交付和指向外部工程的日期链接均被拒绝", (t) => {
  const {id, root, dir, run, base} = fixture(t);
  assert.notEqual(run("deliver", id, "final.mp4", dir, "copy.mp4").code, 0);
  assert.ok(!existsSync(path.join(dir, "copy.mp4")));
  const date = path.dirname(dir),
    elsewhere = path.join(base, "elsewhere");
  renameSync(date, elsewhere);
  symlinkSync(elsewhere, date);
  assert.notEqual(run("set-retention", id, "keep").code, 0);
  assert.ok(existsSync(path.join(root, "projects", id)));
});

test("命令生成字幕、事件和小屏图，识别过期结果及视频帧数变化", (t) => {
  const {id, dir, ok, run} = fixture(t);
  const timing = path.join(dir, "src/timeline.json");
  const data = {
    fps: 30,
    totalFrames: 30,
    cues: {title: 2},
    captions: [{start: 0, end: 0.7, text: "测试"}],
  };
  writeFileSync(timing, JSON.stringify(data));
  assert.match(ok("cues", id, "--shot", "title", "30"), /持续帧数 28/);
  assert.equal(existsSync(path.join(dir, "work/sync/cues.json")), false);
  assert.notEqual(run("cues", id, "--shot", "title", "unknown").code, 0);
  ok("cues", id);
  ok("cues", id, "--check");
  ok("cues", id, "src/timeline.json", "--check");
  writeFileSync(timing, JSON.stringify({...data, totalFrames: 360}));
  assert.notEqual(run("cues", id, "src/timeline.json", "--check").code, 0);
  writeFileSync(
    path.join(dir, "project.json"),
    JSON.stringify({format: {width: 320, height: 180, fps: 30}}),
  );
  const video = path.join(dir, "test.mp4");
  const gen = spawnSync("ffmpeg", [
    "-v",
    "error",
    "-f",
    "lavfi",
    "-i",
    "color=size=320x180:rate=30:duration=1",
    "-c:v",
    "mpeg4",
    video,
  ]);
  assert.equal(gen.status, 0, String(gen.stderr));
  ok(
    "qa",
    id,
    "test.mp4",
    "work/sync/captions.srt",
    "--timeline=work/sync/cues.json",
    "--silent",
    "--sheet",
  );
  assert.ok(readFileSync(path.join(dir, "work/qa/mobile.jpg")).length > 0);
  assert.match(run("qa", id, "test.mp4", "--timeline=src/timeline.json", "--silent").log, /帧数/);
});

test("拒绝经过外部链接写回项目，拒绝静默覆盖交付", (t) => {
  const {id, dir, edit, base, ok, run, read} = fixture(t);
  const link = path.join(base, "back");
  symlinkSync(dir, link);
  assert.notEqual(run("deliver", id, "final.mp4", path.join(link, "nested")).code, 0);
  assert.equal(existsSync(path.join(dir, "nested")), false);
  ok("deliver", id, "final.mp4", edit);
  const before = read();
  assert.notEqual(run("deliver", id, "old.mp4", edit, "final.mp4").code, 0);
  assert.deepEqual(read(), before);
  assert.equal(readFileSync(path.join(edit, "final.mp4"), "utf8"), "final.mp4");
});

test("历史单条交付记录仍会复验", (t) => {
  const {id, ok, read, write, edit, expire} = fixture(t);
  ok("deliver", id, "final.mp4", edit);
  expire();
  const p = read();
  delete p.deliveries;
  delete p.delivery.role;
  write(p);
  assert.match(ok("cleanup-projects"), /通过校验 1/);
  rmSync(p.delivery.path);
  assert.match(ok("cleanup-projects"), /通过校验 0/);
});

test("作废旧交付归档至历史，保护唯一成片，且拒绝覆盖外部已有同名异内容文件", (t) => {
  const {id, dir, edit, ok, run, read} = fixture(t);
  mkdirSync(edit, {recursive: true});
  writeFileSync(path.join(edit, "occupied.png"), "manual-file");
  const conflict = run("deliver", id, "cover.png", edit, "occupied.png");
  assert.notEqual(conflict.code, 0);
  assert.match(conflict.log, /拒绝覆盖/);
  assert.equal(readFileSync(path.join(edit, "occupied.png"), "utf8"), "manual-file");

  ok("deliver", id, "final.mp4", edit);
  ok("deliver", id, "cover.png", edit, "cover-v1.png");
  const before = read();
  const onlyVideo = run("verify-deliveries", id, "--retire", before.delivery.path);
  assert.notEqual(onlyVideo.code, 0);
  assert.match(onlyVideo.log, /唯一正式成片/);

  const oldCover = path.join(edit, "cover-v1.png");
  rmSync(oldCover);
  assert.notEqual(run("verify-deliveries", id).code, 0);
  ok("verify-deliveries", id, "--retire", oldCover, "已被新版替代");
  const after = read();
  assert.equal(after.deliveries.length, 1);
  assert.equal(after.deliveryHistory[0].path, oldCover);
  assert.equal(after.deliveryHistory[0].reason, "已被新版替代");
  assert.deepEqual(after.lifecycle, before.lifecycle);
  ok("verify-deliveries", id);

  mkdirSync(path.join(dir, ".lifecycle-lock"));
  const locked = run("set-retention", id, "keep");
  assert.notEqual(locked.code, 0);
  assert.match(locked.log, /已锁定/);
});
