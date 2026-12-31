/* L1 新手英雄 / 抽卡入库 / 招募令当期UP / 幼儿园孵化 / 自动保存回归 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const zlib = require("zlib");
const ROOT = path.resolve(__dirname, "../..");
const read = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8"));
const store = {};
const sandbox = {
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
const S = sandbox.window.OFFLINE_GAME_SERVER;
const handle = S.handle;
let g = S.state.gdata;
let pass = 0;
function assert(cond, label, extra) {
  if (!cond) { console.error("FAIL", label, extra || ""); process.exitCode = 1; }
  else { pass++; console.log("PASS", label, extra || ""); }
}

// 0) 新手开局就有角色与编队（dict「新手金币抽卡英雄ID」=1 露丝）
assert(g.英雄.length === 3, "新手初始赠送 3 名基础英雄", JSON.stringify(g.英雄.map(h => h.英雄id + ":" + h.名称)));
assert(g.英雄.some(h => h.英雄id === "1" && h.名称 === "露丝"), "新手英雄含 1 号露丝");
assert(g.已拥有英雄.length === 3, "已拥有英雄同步登记");
assert(g.队伍[1] && g.队伍[1].length === 5 && g.队伍[1][0] === g.英雄[0].id, "1 队已编好新手阵容", JSON.stringify(g.队伍[1]));
assert([2, 3, 4, 5, 6].every(t => Array.isArray(g.队伍[t]) && g.队伍[t].every(x => String(x) === "0")),
  "2~6 队初始为空，避免同一实例跨队重复编队吞噬数据");

// 1) 金币单抽 / 十连抽
const heroBefore = g.英雄.length;
const r1 = handle("Game", "coinDraw", { times: 1 });
assert(r1.code === 0 && r1.奖励.length === 1, "金币单抽返回 1 个奖励");
assert(r1.奖励[0].类型 === "宝宝" && r1.奖励[0].名称.endsWith("宝宝"), "抽卡奖励类型为宝宝", JSON.stringify(r1.奖励[0]));
assert(r1.扣减.length === 1 && Number(r1.扣减[0].id) === 3, "金币扣减 200", JSON.stringify(r1.扣减));
assert(g.英雄.length >= heroBefore && g.英雄.some(h => String(h.英雄id) === String(r1.奖励[0].id)), "抽中角色同步进入英雄仓库", JSON.stringify(g.英雄.map(h => h.英雄id)));

const r2 = handle("Game", "coinDraw", { times: 10 });
assert(r2.code === 0 && r2.奖励.length === 10 && r2.奖励.every(x => x.类型 === "宝宝"), "金币十连抽返回 10 个宝宝");

// 2) 招募令（¥19.8 直购）必须固定给当期 UP 角色 10 号茜蒂恩，且不扣单抽券
const ticketBefore = Number(g.背包.find(x => x.id === "7" && x.类型 === "消耗品").数量);
const r3 = handle("Game", "getUpHero", {});
assert(r3.code === 0 && r3.奖励.length === 1 && r3.奖励[0].类型 === "宝宝", "招募令返回宝宝头像奖励", JSON.stringify(r3.奖励));
assert(String(r3.奖励[0].id) === "10" && r3.奖励[0].名称 === "茜蒂恩 宝宝", "招募令固定获得当期UP茜蒂恩(10)", JSON.stringify(r3.奖励[0]));
assert(Number(g.背包.find(x => x.id === "7" && x.类型 === "消耗品").数量) === ticketBefore, "招募令为点击即完成付费，不重复扣单抽券");
assert(g.英雄.some(h => h.英雄id === "10" && h.名称 === "茜蒂恩"), "当期UP茜蒂恩直接进入英雄仓库");
assert(Number(g.统计["招募令获得20250924"].总计) === 1, "招募令获得计数 +1，按钮切换已获得", JSON.stringify(g.统计["招募令获得20250924"]));
assert(g.统计["召唤角色"] && Number(g.统计["召唤角色"].日) === 12, "召唤角色日计数累加到 12", JSON.stringify(g.统计["召唤角色"]));

// 3) 宝宝确实进入背包（客户端 fillBagList 可读）
const babies = g.背包.filter(x => x.类型 === "宝宝");
const babyTotal = babies.reduce((s, x) => s + Number(x.数量), 0);
assert(babies.length >= 3 && babyTotal === 12 && babies.every(x => x.数量 > 0), "宝宝进入背包并持久化（合计 12 只）", JSON.stringify(babies.slice(0,4)));

// 4) 委托孵化 → 加速 → 成长 → 奖励返回英雄实例 id，同名角色允许重复入库
const b0 = babies[0];
const bed = g.魔女幼儿园.床位.find(x => Number(x.状态) === 0);
assert(!!bed, "存在空床位");
const tr = handle("Kindergarten", "train", { bed_pos: bed.位置, baobao_id: b0.id });
assert(tr.code === 0 && Number(bed.状态) === 1 && Number(bed.宝宝id) === Number(b0.id), "放置宝宝到床位", JSON.stringify(bed));
const beforeCount = g.英雄.length;
const grow0 = handle("Kindergarten", "baobaoGrowup", { bed_pos_list: [bed.位置] });
assert(grow0.奖励.length === 0, "未到孵化时间不能提前收获");
bed.结束时间 -= 999999;
S.save(); g = S.state.gdata;
const grow1 = handle("Kindergarten", "baobaoGrowup", { bed_pos_list: [bed.位置] });
assert(grow1.奖励.some(x => x.类型 === "英雄"), "孵化完成返回英雄奖励", JSON.stringify(grow1.奖励));
const heroReward = grow1.奖励.find(x => x.类型 === "英雄");
assert(g.英雄.some(h => h.id === heroReward.id), "孵化奖励 id 为英雄实例 id（UIIcon 可读）", heroReward.id);
assert(g.英雄.length === beforeCount + 1, "同名角色重复孵化新增独立英雄实例（允许重复）");
assert(g.英雄.filter(h => String(h.英雄id) === String(b0.id)).length >= 2, "仓库中同一 英雄id 存在多个实例");
assert(new Set(g.英雄.map(h => h.id)).size === g.英雄.length, "所有英雄实例 id 唯一");
assert(Number(bed.状态) === 0 && bed.宝宝id === undefined, "床位清空");
S.save(); g = S.state.gdata;

// 5) 重复角色的核心用途：合体升星与派遣
const dup = g.英雄.filter(h => String(h.英雄id) === String(b0.id));
const main = dup[0], mat = dup[1];
const mixBefore = Number(g.英雄.find(x => x.id === main.id).合体值);
const mx = handle("Hero", "mix", { hero_id: main.id, hero_list: [mat.id] });
const mixAfter = Number(g.英雄.find(x => x.id === main.id).合体值);
assert(mx.code === 0 && mixAfter > mixBefore, "合体消耗重复素材增加合体值", JSON.stringify({ before: mixBefore, after: mixAfter }));
assert(!g.英雄.some(h => h.id === mat.id), "合体素材从仓库移除");
// 测试货币封顶 99999999，先调低金币以验证派遣到账
g.背包.find(x => x.id === "3" && x.类型 === "货币").数量 = 1000;
const coinBefore = Number(g.背包.find(x => x.id === "3" && x.类型 === "货币").数量);
const sl = handle("Hero", "sell", { hero_id: main.id });
assert(sl.code === 0 && sl.奖励.length > 0, "派遣返回真实奖励", JSON.stringify(sl.奖励));
assert(sl.奖励.some(x => x.名称 && x.名称 !== "奖励1"), "派遣奖励带真实名称");
assert(Number(g.背包.find(x => x.id === "3" && x.类型 === "货币").数量) > coinBefore, "派遣金币到账");
assert(!g.英雄.some(h => h.id === main.id), "派遣英雄离开仓库");
S.save(); g = S.state.gdata;

// 6) 自动保存：模拟重启，从 localStorage 重新加载
const saved = store["mfkwg_offline_save_v1"];
assert(!!saved, "localStorage 存在存档");
const parsed = JSON.parse(saved);
assert(parsed.gdata.英雄.length === g.英雄.length, "重启后英雄保留");
assert(parsed.gdata.英雄.some(h => h.英雄id === "10"), "重启后当期UP茜蒂恩保留");
assert(parsed.gdata.背包.filter(x => x.类型 === "宝宝").length === babies.length, "重启后宝宝背包保留");
assert(parsed.gdata.统计["召唤角色"].日 === 12, "重启后召唤计数保留");
console.log("gacha/save/kindergarten PASS", pass);
