/* L1 离线响应 vs 原服真源全量差异报告（不进 Git） */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const zlib = require("zlib");
const ROOT = path.resolve(__dirname, "../..");

const read = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8"));
const sysdata = read("game/data/sysdata.json");
const initial = read("game/data/initial-state.json");
const samples = read("game/data/action-samples.json");
const schemas = read("game/data/action-schemas.json");
const catalog = read("game/data/action-catalog.json");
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
  window: {
    OFFLINE_SYSDATA: sysdata,
    OFFLINE_INITIAL_STATE: initial,
    OFFLINE_ACTION_SAMPLES: samples
  }
};
vm.createContext(sandbox);
vm.runInContext(patch, sandbox, { filename: "offline-server.js" });
const handle = sandbox.window.OFFLINE_GAME_SERVER.handle;

const COMMON = new Set(["action", "code", "msg", "server", "st", "request", "gdata",
  "task_list", "branch_list", "activity_list", "奖励", "扣减"]);

const keys = Object.keys(schemas.results).sort();
const rows = [];
for (const key of keys) {
  const i = key.indexOf(".");
  const server = key.slice(0, i), action = key.slice(i + 1);
  const real = schemas.results[key];
  const probeFile = path.join(ROOT, ".local/probe", server + "__" + action + ".json");
  let realResp = null;
  try { realResp = JSON.parse(fs.readFileSync(probeFile, "utf8")); } catch (e) {}
  let off = null, err = null;
  try { off = handle(server, action, real.sample_request || {}); } catch (e) { err = String(e); }
  const rc = realResp ? realResp.code : real.code;
  const rm = realResp ? (realResp.msg || null) : real.msg;
  const oc = off ? off.code : null;
  const om = off ? (off.msg || null) : null;
  const realKeys = realResp ? Object.keys(realResp).filter(k => !COMMON.has(k)) : [];
  const offKeys = off ? Object.keys(off).filter(k => !COMMON.has(k)) : [];
  const missKeys = realKeys.filter(k => !offKeys.includes(k));
  const extraKeys = offKeys.filter(k => !realKeys.includes(k));
  const diffs = [];
  if (err) diffs.push("ERROR:" + err);
  if (rc !== oc) diffs.push(`code:${rc}!=${oc}`);
  if (rm !== om) diffs.push(`msg:${JSON.stringify(rm)}!=${JSON.stringify(om)}`);
  if (missKeys.length) diffs.push("missing:" + missKeys.join(","));
  if (extraKeys.length) diffs.push("extra:" + extraKeys.join(","));
  rows.push({ key, realCode: rc, offCode: oc, realMsg: rm, offMsg: om,
    realKeys, offKeys, missKeys, extraKeys, diffs });
}

const codeDiff = rows.filter(r => r.diffs.some(d => d.startsWith("code:")));
const msgDiff = rows.filter(r => r.diffs.some(d => d.startsWith("msg:")));
const keyDiff = rows.filter(r => r.missKeys.length || r.extraKeys.length);
const clean = rows.filter(r => !r.diffs.length);
console.log(`TOTAL ${rows.length} CLEAN ${clean.length} CODE_DIFF ${codeDiff.length} MSG_DIFF ${msgDiff.length} KEY_DIFF ${keyDiff.length}`);
console.log("\n=== CODE DIFF ===");
for (const r of codeDiff) console.log(`  ${r.key}: real=${r.realCode}(${r.realMsg}) off=${r.offCode}(${r.offMsg})`);
console.log("\n=== KEY DIFF (missing real keys) ===");
for (const r of keyDiff.filter(r => r.missKeys.length)) console.log(`  ${r.key}: miss=[${r.missKeys.join(",")}]`);
console.log("\n=== EXTRA KEYS ===");
for (const r of keyDiff.filter(r => r.extraKeys.length)) console.log(`  ${r.key}: extra=[${r.extraKeys.join(",")}]`);
fs.writeFileSync(path.join(ROOT, ".local/verify/diff-report.json"), JSON.stringify(rows, null, 2));
