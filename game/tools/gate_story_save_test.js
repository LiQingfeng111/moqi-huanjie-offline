/* L1 战斗结算 / 关卡解锁 / 剧情逐章标记 / 即时存档回归 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const zlib = require("zlib");
const ROOT = path.resolve(__dirname, "../..");
const read = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8"));
let store = {};
let sandbox = null;
function boot(preload) {
  store = preload ? { mfkwg_offline_save_v1: JSON.stringify(preload) } : {};
  sandbox = {
    console: { log() {}, error(...a) { console.error("[TEST]", ...a); } },
    Date, Math, JSON, parseInt, parseFloat, isNaN, String, Number, Object, Array, RegExp, Error,
    setInterval() {}, setTimeout() {}, clearInterval() {},
    cc: { sys: { localStorage: {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); }
    } } },
    pako: { deflate: (s) => zlib.deflateSync(Buffer.from(s, "utf8")) },
    window: {
      OFFLINE_SYSDATA: read("game/data/sysdata.json"),
      OFFLINE_INITIAL_STATE: read("game/data/initial-state.json"),
      OFFLINE_ACTION_SAMPLES: read("game/data/action-samples.json")
    }
  };
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(ROOT, "game/patch/offline-server.js"), "utf8"), sandbox);
  return sandbox.window.OFFLINE_GAME_SERVER;
}
let pass = 0;
function assert(cond, label, extra) {
  if (!cond) { console.error("FAIL", label, extra || ""); process.exitCode = 1; }
  else { pass++; console.log("PASS", label, extra || ""); }
}

const S = boot();
const handle = S.handle;
const g = S.state.gdata;

// 1) 剧情标记：默认不预填任何章节，checkbeginer 才能逐章触发 showGuide
assert(!Array.isArray(g.引导) || g.引导.length === 0, "新档不预填引导标记，剧情保持可播", JSON.stringify(g.引导));

// 2) Gate.win 按真实 gate_id 与 data_关卡 字段发奖励
const lvBefore = Number(g.资料.等级 || 1);
const expBefore = Number(g.资料.经验 || 0);
const bagBefore = JSON.stringify(g.背包);
const r = handle("Gate", "win", {
  gate_id: 3, team_no: 1, star: 3, sec: 42, survival: [g.英雄[0].id], death: [], task: [1, 1, 1], mvp: g.英雄[0].id
});
assert(r.code === 0, "Gate.win code=0", r.msg);
assert(Array.isArray(r.奖励) && r.奖励.length >= 5, "战斗胜利返回完整奖励列表", JSON.stringify(r.奖励));
assert(r.奖励.some(x => x.类型 === "货币" && x.id === "3" && Number(x.数量) === 24), "发放关卡金币 24");
assert(r.奖励.some(x => x.类型 === "经验" && Number(x.数量) === 12), "发放账号经验 12");
assert(r.奖励.some(x => x.类型 === "魔女经验" && Number(x.数量) === 6), "发放出战英雄魔女经验 6");
assert(r.奖励.some(x => x.类型 === "装备"), "发放随机装备与星级通关奖励");
assert(Number(g.资料.经验) + Number(g.资料.等级) >= expBefore + lvBefore, "账号经验已累计");
assert(JSON.stringify(g.背包) !== bagBefore, "奖励已实际写入背包");

// 3) 关卡解锁：写 gdata.关卡[类型][gate_id] 与普通关卡ID
assert(g.关卡 && g.关卡["普通"] && g.关卡["普通"]["3"], "写入 1-1 通关记录");
assert(Array.isArray(g.关卡["普通"]["3"].任务) && g.关卡["普通"]["3"].首次通关 === true, "记录三星任务与首次通关");
assert(Number(g.资料.普通关卡ID) >= 4, "普通关卡ID推进到 4", g.资料.普通关卡ID);

// 4) 连续通两关，首次通关标记不串台
const r4 = handle("Gate", "win", { gate_id: 4, team_no: 1, star: 2, sec: 60, task: [1, 1, 0] });
assert(r4.code === 0 && r4.奖励.length >= 4, "1-2 胜利正常发奖励");
assert(g.关卡["普通"]["3"].首次通关 === true && g.关卡["普通"]["4"].首次通关 === true, "两关首次通关标记各自独立");
assert(Number(g.资料.普通关卡ID) >= 5, "关卡ID推进到 5", g.资料.普通关卡ID);

// 5) Player.finishGuide 只写当前章节（对象 {title}，不预填其他章节）
const fg = handle("Player", "finishGuide", { guide: { title: "第一章第十三部分" } });
assert(fg.code === 0 && fg.gdata.引导.length === 1 && fg.gdata.引导[0].title === "第一章第十三部分",
  "finishGuide 仅标记当前章节且不转字符串", JSON.stringify(fg.gdata.引导));
assert(!fg.gdata.引导.some(x => x.title === "第二章第一部分"), "后续章节剧情仍可触发");

// 6) 每次操作后立即落盘
S.save();
const disk = JSON.parse(store.mfkwg_offline_save_v1);
assert(disk.gdata.关卡["普通"]["4"] && disk.gdata.引导[0].title === "第一章第十三部分", "即时存档包含刚完成的关卡与剧情标记");

// 7) r4 旧存档一次性迁移：预填 72 章清空，进度与英雄保留
const legacy = JSON.parse(JSON.stringify(disk));
legacy.extra = {};
const titles = fs.readFileSync(path.join(ROOT, "game/patch/offline-server.js"), "utf8")
  .match(/"第[一二三四]章第[一二三四五六七八九十]+部分"/g)
  .map(t => t.replace(/"/g, ""));
while (titles.length < 72) titles.push("预填章节" + titles.length);
legacy.gdata.引导 = titles.map(t => ({ title: t }));
const S2 = boot(legacy);
assert(S2.state.gdata.引导.length === 0, "r4 预填 72 章旧存档自动重置，剧情恢复", S2.state.gdata.引导.length);
assert(!!S2.state.gdata.关卡["普通"]["4"], "旧存档关卡进度保留");
assert(S2.state.gdata.英雄.length === g.英雄.length, "旧存档英雄保留");

console.log("gate/story/save PASS " + pass);
