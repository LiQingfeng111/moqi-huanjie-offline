/* 竞技场完整链路离线验证（不进 Git） */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const zlib = require("zlib");
const ROOT = path.resolve(__dirname, "../..");
const read = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8"));
const store = {};
const sandbox = {
  console: { log() {}, error(...a) { console.error("[PVP]", ...a); } },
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
const H = sandbox.window.OFFLINE_GAME_SERVER.handle;
const S = sandbox.window.OFFLINE_GAME_SERVER.state;
const oppList = read("game/data/action-samples.json").actions["Pvp.getOpponent"].extra.list;
const opp = oppList[0];
const pid = S.gdata.资料.id;
function step(name, server, action, data, check) {
  const r = H(server, action, data || {});
  const ok = check(r);
  console.log((ok ? "PASS " : "FAIL ") + name + " " + server + "." + action + " code=" + r.code + " msg=" + (r.msg || ""));
  if (!ok) { console.log(JSON.stringify(r).slice(0, 1200)); process.exitCode = 1; }
  return r;
}
console.log("opponent:", opp["资料"].id, opp["资料"].名字, "team:", JSON.stringify(opp["队伍"]));
const gt = step("取对手防守阵容", "Team", "getTeam", { opponent_id: opp["资料"].id, team_no: 5 },
  (r) => r.code === 0 && Array.isArray(r.data) && r.data.filter(x => x && Number(x["英雄id"]) > 0).length >= 2);
console.log("  defense heroes:", JSON.stringify(gt.data.map(x => x ? (x["英雄id"] + ":" + x["名称"]) : null)));
step("保存攻击队伍(6)", "Team", "setup_save", { team_no: 6, team: [1, 2, 3, 0, 0] },
  (r) => r.code === 0 && Array.isArray(S.gdata.队伍[6]) && S.gdata.队伍[6][0] === S.gdata.英雄[0].id);
const ch = step("发起挑战", "Pvp", "challenge", { challenger: pid, defender: opp["资料"].id },
  (r) => r.code === 0 && r.taskid && S.gdata.统计["竞技场次数"].日 === 7);
const fr = step("胜利结算(result=win)", "Pvp", "fightResult",
  { result: "win", challenger: pid, defender: opp["资料"].id, taskid: ch.taskid, sec: 0 },
  (r) => r.code === 0 && r.新积分 > r.原积分 && r.奖励 && r.奖励[0].数量 === 2 && r.request.result === "win");
console.log("  score:", fr.原积分, "->", fr.新积分, "grade:", S.gdata.资料.竞技场段位, "reward:", JSON.stringify(fr.奖励));
const rec = step("挑战记录", "Pvp", "getRecord", {},
  (r) => r.code === 0 && Array.isArray(r.list) && r.list.length === 1 && r.list[0].result === "win" && r.list[0].defender_data["英雄"].length > 0);
console.log("  record:", JSON.stringify({ result: rec.list[0].result, defender: rec.list[0].defender_data["资料"].名字, fight_time: rec.list[0].fight_time }));
const ex = step("竞技场商店兑换 2 个(id=7)", "Pvp", "exchange", { id: 7, count: 2 },
  (r) => r.code === 0 && r.奖励 && r.奖励[0].数量 === 2 && r.扣减[0].数量 === 40);
console.log("  exchange reward:", JSON.stringify(ex.奖励), "cost:", JSON.stringify(ex.扣减));
step("虹石购买次数", "Pvp", "buyPvpTimesByDiamond", {},
  (r) => r.code === 0 && S.gdata.统计["竞技场次数"].日 === 8 && S.gdata.统计["竞技场虹石补充次数"].日 === 1);
step("挑战券补充 2 次", "Pvp", "exchangePvpTimesByTicket", { count: 2 },
  (r) => r.code === 0 && S.gdata.统计["竞技场次数"].日 === 10 && S.gdata.统计["竞技场券补充次数"].日 === 2);
const lose = step("发起挑战2", "Pvp", "challenge", { challenger: pid, defender: opp["资料"].id }, (r) => r.code === 0 && r.taskid);
const lr = step("失败结算(result=lose)", "Pvp", "fightResult",
  { result: "lose", challenger: pid, defender: opp["资料"].id, taskid: lose.taskid },
  (r) => r.code === 0 && r.新积分 === r.原积分 && r.奖励[0].数量 === 1);
console.log("  lose score:", lr.原积分, "->", lr.新积分, "coin:", lr.奖励[0].数量);
S.gdata.统计["竞技场次数"].日 = 0;
step("次数耗尽拒绝挑战", "Pvp", "challenge", { challenger: pid, defender: opp["资料"].id },
  (r) => r.code === -1 && r.msg === "挑战次数不足");
