/* L1 原服影子玩家 vs 离线服务端 逐步对照（不进 Git） */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const zlib = require("zlib");
const ROOT = path.resolve(__dirname, "../..");
const read = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8"));
const sysdata = read("game/data/sysdata.json");
const initial = read("game/data/initial-state.json");
const samples = read("game/data/action-samples.json");
const shadow = read(".local/verify/shadow-probe.json");
const patch = fs.readFileSync(path.join(ROOT, "game/patch/offline-server.js"), "utf8");

const store = {};
const sandbox = {
  console: { log() {}, error(...a) { console.error("[HARNESS]", ...a); } },
  Date, Math, JSON, parseInt, parseFloat, isNaN, String, Number, Object, Array, RegExp, Error,
  setInterval() {}, setTimeout() {}, clearInterval() {},
  cc: { sys: { localStorage: {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); }
  } } },
  pako: { deflate: (s) => zlib.deflateSync(Buffer.from(s, "utf8")) },
  window: { OFFLINE_SYSDATA: sysdata, OFFLINE_INITIAL_STATE: initial, OFFLINE_ACTION_SAMPLES: samples }
};
vm.createContext(sandbox);
vm.runInContext(patch, sandbox, { filename: "offline-server.js" });
const handle = sandbox.window.OFFLINE_GAME_SERVER.handle;
const COMMON = new Set(["action", "code", "msg", "server", "st", "request", "gdata",
  "task_list", "branch_list", "activity_list", "奖励", "扣减",
  "friend_list", "red_point", "mail_list", "friend_apply_list", "new_chat_list", "new_guild_chat"]);

function norm(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === "object") return JSON.stringify(v, Object.keys(v).sort());
  return String(v);
}

const rows = [];
const OFF_STATE = sandbox.window.OFFLINE_GAME_SERVER.state;
for (const s of shadow.steps) {
  const key = s.server + "." + s.action;
  const real = s.resp || {};
  // 消除随机抽卡带来的伪差异：对照沙箱同步原服当前英雄集合，仅用于对齐条件校验
  if (real.gdata && Array.isArray(real.gdata.英雄)) {
    const realIds = real.gdata.英雄.map(h => String(h.英雄id || h.id));
    OFF_STATE.gdata.英雄 = OFF_STATE.gdata.英雄.filter(h => realIds.includes(String(h.英雄id || h.id)));
    for (const h of real.gdata.英雄) {
      const id = String(h.英雄id || h.id);
      if (!OFF_STATE.gdata.英雄.some(x => String(x.英雄id || x.id) === id)) {
        OFF_STATE.gdata.英雄.push({ id: id, 英雄id: id, 名称: h.名称, 等级: h.等级 || 1, 星级: h.星级 || 1 });
      }
    }
    OFF_STATE.gdata.已拥有英雄 = (real.gdata.已拥有英雄 || []).map(String);
  }
  let off = null, err = null;
  try { off = handle(s.server, s.action, s.data); } catch (e) { err = String(e.stack || e).split("\n").slice(0, 2).join(" | "); }
  const diffs = [];
  if (err) diffs.push("THROW:" + err);
  if (!err) {
    if (real.code !== off.code) diffs.push(`code:${real.code}!=${off.code}`);
    if ((real.msg || null) !== (off.msg || null)) diffs.push(`msg:${JSON.stringify(real.msg || null)}!=${JSON.stringify(off.msg || null)}`);
    const rk = Object.keys(real).filter(k => !COMMON.has(k));
    const ok = Object.keys(off).filter(k => !COMMON.has(k));
    for (const k of rk) {
      if (!(k in off)) diffs.push("missing:" + k);
      else if (norm(real[k]) !== norm(off[k])) diffs.push("value:" + k);
    }
    for (const k of ok) if (!(k in real)) diffs.push("extra:" + k);
  }
  rows.push({ key, data: s.data, realCode: real.code, offCode: off && off.code,
    realMsg: real.msg || null, offMsg: off && (off.msg || null), diffs });
}
const clean = rows.filter(r => !r.diffs.length);
const bad = rows.filter(r => r.diffs.length);
console.log(`TOTAL ${rows.length} CLEAN ${clean.length} DIFF ${bad.length}`);
console.log("\n=== DIFF BY STEP ===");
bad.forEach((r, i) => console.log(`${String(i+1).padStart(3)} ${r.key} real=${r.realCode}(${r.realMsg}) off=${r.offCode}(${r.offMsg}) :: ${r.diffs.join(" | ")}`));
const byServer = {};
for (const r of bad) byServer[r.key.split(".")[0]] = (byServer[r.key.split(".")[0]] || 0) + 1;
console.log("\n=== DIFF BY SERVER ===", JSON.stringify(byServer));
fs.writeFileSync(path.join(ROOT, ".local/verify/shadow-diff.json"), JSON.stringify(rows, null, 2));
