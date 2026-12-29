/* L1 离线服务端全量回归校验（不进 Git） */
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
const consoleLog = { log() {}, error(...a) { console.error("[HARNESS]", ...a); } };
const sandbox = {
  console: consoleLog,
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

const sent = new Set(catalog.actions.filter(a => a.sent).map(a => a.server + "." + a.action));
const bound = new Set(catalog.actions.filter(a => a.bound).map(a => a.server + "." + a.action));
const results = schemas.results;
const all = new Set([...sent, ...bound, ...Object.keys(results), ...Object.keys(samples.actions)]);

let ok = 0, thrown = 0, empty = 0;
const errors = [];
const missingKeys = [];
let codeDist = {};

for (const key of [...all].sort()) {
  const dot = key.indexOf(".");
  const server = key.slice(0, dot), action = key.slice(dot + 1);
  const req = (results[key] && results[key].sample_request) || {};
  try {
    const resp = handle(server, action, req);
    if (!resp || typeof resp !== "object") { empty++; errors.push(key + " -> non-object"); continue; }
    ok++;
    codeDist[resp.code] = (codeDist[resp.code] || 0) + 1;
    const real = results[key];
    if (real && Array.isArray(real.response_keys)) {
      const have = new Set(Object.keys(resp));
      const miss = real.response_keys.filter(k => !have.has(k));
      if (miss.length) missingKeys.push([key, miss, real.code]);
    }
  } catch (e) {
    thrown++;
    errors.push(key + " -> " + e.stack.split("\n").slice(0, 2).join(" | "));
  }
}
console.log("TOTAL", all.size, "SENT", sent.size, "BOUND", bound.size,
  "OK", ok, "THROWN", thrown, "EMPTY", empty);
console.log("CODE DIST", JSON.stringify(codeDist));
console.log("MISSING KEYS", missingKeys.length);
for (const [k, miss, rc] of missingKeys.slice(0, 40)) console.log("  ", k, "realCode=" + rc, "miss=" + miss.join(","));
console.log("ERRORS", errors.length);
for (const e of errors.slice(0, 40)) console.log("  ", e);
