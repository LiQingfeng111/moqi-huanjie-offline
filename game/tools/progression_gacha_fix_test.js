/* L1 经验升级 / 月卡限购 / 队列与星级互斥 / 招募概率真源回归 */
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
  if (!cond) { console.error("FAIL", label, extra === undefined ? "" : extra); process.exitCode = 1; }
  else { pass++; console.log("PASS", label, extra === undefined ? "" : extra); }
}
function bag(g, id, type) {
  return g.背包.find(x => String(x.id) === String(id) && x["类型"] === type);
}
const sys = read("game/data/sysdata.json");

const S = boot();
const handle = S.handle;
const g = S.state.gdata;

// ===== 1. 经验条满即升级（账号经验 + 英雄经验）=====
const accTbl = sys["data_账号_等级"];
const needLv1 = Number(accTbl[0]["升级所需经验"]);
const needLv2 = Number(accTbl[1]["升级所需经验"]);
g.资料.等级 = 1; g.资料.经验 = 0;
// 通过战斗结算触发 addExp：1-1 给 12 账号经验，打两关跨 1->2->3
handle("Gate", "win", { gate_id: 3, team_no: 1, star: 3, sec: 40 });
handle("Gate", "win", { gate_id: 3, team_no: 1, star: 3, sec: 40 });
handle("Gate", "win", { gate_id: 3, team_no: 1, star: 3, sec: 40 });
let expectExp = 12 * 3, expectLv = 1;
while (expectLv < accTbl.length && expectExp >= Number(accTbl[expectLv - 1]["升级所需经验"])) {
  expectExp -= Number(accTbl[expectLv - 1]["升级所需经验"]);
  expectLv++;
}
assert(Number(g.资料.等级) === expectLv && Number(g.资料.经验) === expectExp,
  "账号经验按 data_账号_等级.升级所需经验 连续升级", `等级=${g.资料.等级} 经验=${g.资料.经验} 期望=${expectLv}/${expectExp}`);
assert(String(g.资料.体力上限) === String(accTbl[expectLv - 1]["体力上限"]),
  "升级同步体力上限", g.资料.体力上限);

// 英雄经验瓶：大经验瓶 1500 具体值，触发实际升级与 h.升级 标记
// 真源 data_账号_等级.角色等级上限 = 院长等级，因此先提升院长等级以放开角色等级上限
g.资料.等级 = 20; g.资料.经验 = 0; g.资料.体力上限 = "39";
const hero = g.英雄[0];
hero.等级 = 1; hero.经验 = 0;
g.背包.push({ id: "3", "类型": "消耗品", "名称": "大经验瓶", "数量": 2 });
const expRes = handle("Hero", "useExpItem", { hero_id: hero.id, item_id: 3, count: 1 });
const heroAfter = g.英雄.find(x => x.id === hero.id);
assert(expRes.code === 0 && Number(heroAfter.等级) > 1 && expRes.角色升级 === true && heroAfter.升级 === 1,
  "使用大经验瓶按 data_角色_等级消耗 升级英雄", `等级=${heroAfter.等级} 经验=${heroAfter.经验}`);
assert(Number(bag(g, 3, "消耗品").数量) === 1, "经验瓶实际扣减 1 个");
const beforeOneKey = Number(heroAfter.等级);
const oneKey = handle("Hero", "oneKeyUpLevel", { hero_id: hero.id });
const heroAfter2 = g.英雄.find(x => x.id === hero.id);
assert(oneKey.code === 0 && Number(heroAfter2.等级) > beforeOneKey && Number(bag(g, 3, "消耗品").数量) === 0,
  "一键升级消耗剩余经验瓶并提升等级", `${beforeOneKey}->${heroAfter2.等级}`);

// ===== 2. 月卡生效期内不得重复购买，每日奖励按真源发放 =====
const gifts1 = handle("PayShop", "getChargeGift", {});
const card1 = gifts1.礼包列表.find(x => String(x.id) === "5002");
assert(card1 && card1["可购"] === "是", "未购月卡时 月卡权益 可购=是");
const buy1 = handle("PayShop", "PayMouthCard", {});
assert(buy1.code === 0 && Number(g.资料.月卡剩余天数) === 30, "首次购买月卡生效 30 天", g.资料.月卡剩余天数);
assert(buy1.奖励.some(x => x["类型"] === "货币" && x.id === "4" && Number(x.数量) === 300),
  "月卡购买奖励按 data_字典=300 虹石");
const buy2 = handle("PayShop", "PayMouthCard", {});
assert(buy2.code !== 0 && Number(g.资料.月卡剩余天数) === 30, "月卡生效期拒绝重复购买", buy2.msg);
const gifts2 = handle("PayShop", "getChargeGift", {});
assert(gifts2.礼包列表.find(x => String(x.id) === "5002")["可购"] === "否",
  "购买后 getChargeGift 返回 可购=否（与真源一致）");
const stone0 = Number(bag(g, 4, "货币").数量);
const energy0 = Number(bag(g, 5, "货币").数量);
const claim1 = handle("Activity", "RewardMouthCard", {});
assert(claim1.code === 0 && Number(g.资料.月卡剩余天数) === 29, "领取月卡每日奖励扣 1 天");
assert(claim1.奖励.some(x => x.id === "4" && Number(x.数量) === 60)
  && claim1.奖励.some(x => x.id === "5" && Number(x.数量) === 50),
  "月卡每日奖励按真源 60 虹石+50 能量（非写死 100 虹石）", JSON.stringify(claim1.奖励));
assert(claim1.奖励.some(x => x["类型"] === "货币" && x.id === "5" && x["名称"] === "能量"),
  "能量奖励名称与类型按真源解析（体验层货币锁定为 99999999，故背包数值不累加）");
const claim2 = handle("Activity", "RewardMouthCard", {});
assert(claim2.code !== 0, "同一天不可重复领取月卡奖励", claim2.msg);

// ===== 3. 人物队列与不同星级互斥（合体素材真源筛选 + 队列清理）=====
// 基于真源英雄实例结构构造可控星级/名称实例
const base = JSON.parse(JSON.stringify(g.英雄[0]));
function addCustom(hid, star, lock) {
  const def = sys["data_角色"].find(x => String(x.id) === String(hid));
  const h = JSON.parse(JSON.stringify(base));
  h.id = "test_" + hid + "_" + star + "_" + g.英雄.length;
  h.英雄id = String(hid);
  h.名称 = def.名称;
  h.星级 = star;
  h.锁定 = lock ? 1 : 0;
  h.合体值 = 0;
  h.等级 = 1;
  g.英雄.push(h);
  return h;
}
const main4 = addCustom("1", 4, false);        // 4 星露丝
const mat4a = addCustom("1", 3, false);        // 同名 3 星素材
const mat5 = addCustom("1", 5, false);         // 同名 5 星（星级高于主英雄，禁止吞）
const other5 = addCustom("10", 5, false);      // 异名 5 星（禁止吞）
const inTeam1 = g.英雄[0];                     // 已在 1 队（禁止吞）
const beforeMix = g.英雄.length;
const mixRes = handle("Hero", "oneKeyMix", { hero_id: main4.id });
assert(mixRes.code === 0 && g.英雄.length === beforeMix - 1,
  "一键合体只消耗允许的同名低星素材", `消耗=${beforeMix - g.英雄.length}`);
assert(g.英雄.some(x => x.id === main4.id) && g.英雄.some(x => x.id === mat5.id)
  && g.英雄.some(x => x.id === other5.id) && g.英雄.some(x => x.id === inTeam1.id),
  "4 星与 5 星、异名、已上阵英雄均共存不被吞");
assert(!g.英雄.some(x => x.id === mat4a.id), "同名低星素材正确消耗");
const explicit = handle("Hero", "mix", { hero_id: main4.id, hero_list: [mat5.id, other5.id, inTeam1.id] });
assert(explicit.code !== 0 && g.英雄.some(x => x.id === mat5.id) && g.英雄.some(x => x.id === other5.id),
  "显式 mix 也拒绝高星/异名/上阵素材");

// 队伍保存：剔除失效 id、重复 id，且同一实例不跨队
const staleTeam = handle("Team", "setup_save", { team_no: 2, team: [mat5.id, other5.id, "9999999", mat5.id, 0] });
assert(staleTeam.code === 0 && Array.isArray(g.队伍[2]) && g.队伍[2].length === 5
  && g.队伍[2][0] === mat5.id && g.队伍[2][1] === other5.id
  && String(g.队伍[2][2]) === "0" && String(g.队伍[2][3]) === "0",
  "队伍队列去重并剔除失效英雄 id", JSON.stringify(g.队伍[2]));
handle("Team", "setup_save", { team_no: 3, team: [mat5.id, 0, 0, 0, 0] });
assert(String(g.队伍[2][0]) === "0" && g.队伍[3][0] === mat5.id,
  "同一实例不会同时存在于两支队列");
const dispatch = handle("Hero", "sell", { hero_id: mat5.id });
assert(dispatch.code === 0 && String(g.队伍[3][0]) === "0" && !g.英雄.some(x => x.id === mat5.id),
  "英雄派遣后同步清理所有队列中的残留 id");

// ===== 4. 招募概率真源 =====
const realRandom = Math.random;
function setRand(seq) {
  let i = 0;
  Math.random = () => seq[i++ % seq.length];
}
// 概率列必须按「本轮保底第 N 次 = 抽卡没三星.总计 + 1」，而非「当日召唤次数」
// 用 roll=0.015（1500/100000）区分档位：
//   第 1~10 次：三星累计 1200 -> 0.015 命中 2 星（累计 63000）
//   第 11~20 次：三星累计 1900 -> 0.015 命中 3 星
g.资料.普通关卡ID = 30; // 解锁全部卡池角色
g.统计["召唤角色"] = { 总计: 25, 月: 25, 周: 25, 日: 25 }; // 故意与保底进度不同
g.统计["抽卡没三星"] = { 总计: 0, 月: 0, 周: 0, 日: 0 };
g.统计["下轮保底up"] = { 总计: 0, 月: 0, 周: 0, 日: 0 };
setRand([0.015, 0.99, 0.99, 0.99]);
const drawA = handle("Game", "diamondDraw", { times: 1 });
assert(drawA.code === 0 && drawA.奖励.length
  && Number(sys["data_角色"].find(x => String(x.id) === drawA.奖励[0].id).星级) === 2,
  "概率列按本轮保底进度取（第 1 抽 => 概率1-10，0.015 命中 2 星）",
  JSON.stringify(drawA.奖励));
g.统计["召唤角色"] = { 总计: 0, 月: 0, 周: 0, 日: 0 };
g.统计["抽卡没三星"] = { 总计: 10, 月: 10, 周: 10, 日: 10 };
setRand([0.015, 0.99, 0.99, 0.99]);
const drawB = handle("Game", "diamondDraw", { times: 1 });
assert(drawB.code === 0 && drawB.奖励.length
  && Number(sys["data_角色"].find(x => String(x.id) === drawB.奖励[0].id).星级) === 3,
  "第 11 抽切到概率11-20 档（0.015 命中 3 星）", JSON.stringify(drawB.奖励));
// 39 连未出 3 星必得 3 星，且第 38 抽后下轮保底标记生效
g.统计["召唤角色"] = { 总计: 0, 月: 0, 周: 0, 日: 0 };
g.统计["抽卡没三星"] = { 总计: 38, 月: 38, 周: 38, 日: 38 };
g.统计["下轮保底up"] = { 总计: 1, 月: 1, 周: 1, 日: 1 };
setRand([0.999999]);
const pity = handle("Game", "diamondDraw", { times: 1 });
const pityDef = sys["data_角色"].find(x => String(x.id) === pity.奖励[0].id);
assert(pity.code === 0 && Number(pityDef.星级) === 3 && String(pityDef.id) === "10",
  "39 次保底 + 下轮保底up=1 必得当期 UP 茜蒂恩", JSON.stringify(pity.奖励));
assert(Number(g.统计["抽卡没三星"].总计) === 0 && Number(g.统计["下轮保底up"].总计) === 0,
  "获得活动角色后保底与下轮保底标记重置");
// 十连必出 2 星或以上
g.统计["抽卡没三星"] = { 总计: 0, 月: 0, 周: 0, 日: 0 };
setRand([0.999999]);
const ten = handle("Game", "diamondDraw", { times: 10 });
assert(ten.code === 0 && ten.奖励.length === 10
  && ten.奖励.some(x => Number(sys["data_角色"].find(d => String(d.id) === x.id).星级) >= 2),
  "十连召唤必出 2 星或以上角色");
// 活动池三星：活动角色占 50%，其余三星均分剩余 50%
g.统计["抽卡没三星"] = { 总计: 0, 月: 0, 周: 0, 日: 0 };
g.资料.普通关卡ID = 30;
g.统计["召唤角色"] = { 总计: 0, 月: 0, 周: 0, 日: 0 };
let upHits = 0, seed = 123456789;
function lcg() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
for (let i = 0; i < 400; i++) {
  // 每次单抽重置日/周上限与保底进度，保证 400 个独立样本
  g.统计["召唤角色"] = { 总计: 0, 月: 0, 周: 0, 日: 0 };
  g.统计["抽卡没三星"] = { 总计: 0, 月: 0, 周: 0, 日: 0 };
  setRand([0.001, lcg(), lcg(), lcg()]); // 先命中 3 星档（<0.012），再按独立随机数判定 50% UP
  const d = handle("Game", "diamondDraw", { times: 1 });
  if (d.奖励 && d.奖励.length && String(d.奖励[0].id) === "10") upHits++;
}
assert(upHits >= 170 && upHits <= 230, "活动池 3 星中活动角色约占 50%", `${upHits}/400`);
// 招募令每期限 1 次
g.统计["招募令获得20250924"] = { 总计: 0, 月: 0, 周: 0, 日: 0 };
const up1 = handle("Game", "getUpHero", {});
assert(up1.code === 0 && up1.奖励[0].id === "10", "招募令必得当期 UP");
const up2 = handle("Game", "getUpHero", {});
assert(up2.code !== 0, "同一期限招募令不可重复领取", up2.msg);
Math.random = realRandom;

// ===== 5. 即时存档保留经验、月卡与英雄 =====
S.save();
const saved = JSON.parse(store.mfkwg_offline_save_v1);
assert(Number(saved.gdata.资料.等级) === Number(g.资料.等级) && Number(saved.gdata.资料.等级) > expectLv
  && Number(saved.gdata.资料.月卡剩余天数) < 30
  && Array.isArray(saved.gdata.英雄) && saved.gdata.英雄.some(x => x.id === other5.id),
  "经验/月卡/英雄队列状态已落盘");

console.log("progression/gacha/queue PASS", pass);
