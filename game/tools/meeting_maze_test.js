/* L1 奇遇事件 / 晶石迷宫真源状态机回归 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const zlib = require("zlib");
const ROOT = path.resolve(__dirname, "../..");
const read = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8"));
let store = {};
let sandbox = null;
function boot(preload, randomValue) {
  const M = Object.create(Math);
  M.random = () => (randomValue === undefined ? 0 : randomValue);
  store = preload ? { mfkwg_offline_save_v1: JSON.stringify(preload) } : {};
  sandbox = {
    console: { log() {}, error(...a) { console.error("[TEST]", ...a); } },
    Date, Math: M, JSON, parseInt, parseFloat, isNaN, String, Number, Object, Array, RegExp, Error,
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

const S = boot(null, 0);
const handle = S.handle;
const g = S.state.gdata;
const sys = read("game/data/sysdata.json");

// ===== 奇遇真源 data_事件_奇遇 =====
const chk = handle("Game", "checkOnlineEvent", {});
assert(chk.code === 0 && Array.isArray(chk.tips) && chk.tips[0] === "好像错过了什么有意思的事情……",
  "checkOnlineEvent 返回原服 tips 关闭信号");

const ev1 = handle("Game", "onlineEvent", { name: "冒险界面" });
assert(ev1.code === 0 && g.奇遇.事件 && Number(g.奇遇.事件.id) === 1,
  "按触发界面与发生率生成奇遇 1 野外休憩", JSON.stringify(g.奇遇.事件));
const coin0 = Number(g.背包.find(x => x["类型"] === "货币" && x.id === "5")?.数量 || 0);
const rw1 = handle("Game", "rewardOnlineEvent", { id: 1 });
assert(rw1.code === 0 && Array.isArray(rw1.奖励) && rw1.奖励.length === 1
  && rw1.奖励[0]["类型"] === "货币" && rw1.奖励[0].id === "5" && Number(rw1.奖励[0].数量) === 20,
  "奇遇 1 按真源发放 货币,5,20", JSON.stringify(rw1.奖励));
assert(coin0 === 99999999 && Number(g.背包.find(x => x["类型"] === "货币" && x.id === "5")?.数量 || 0) === 99999999,
  "货币按体验层要求锁定 99999999");
assert(!g.奇遇.事件 || g.奇遇.事件.id === undefined, "领取后清空当前奇遇事件");

const ev2 = handle("Game", "onlineEvent", { name: "珍宝阁" });
assert(ev2.code === 0 && Number(g.奇遇.事件.id) === 2, "珍宝阁命中奇遇 2 希亚抽奖");
const rw2 = handle("Game", "rewardOnlineEvent", { id: 2 });
assert(rw2.code === 0 && rw2.奖励.length === 1 && rw2.奖励[0]["类型"] === "消耗品" && rw2.奖励[0].id === "6",
  "概率组按 random=0 命中首组 消耗品,6,1", JSON.stringify(rw2.奖励));
assert(g.背包.some(x => x["类型"] === "消耗品" && x.id === "6" && Number(x.数量) >= 1),
  "非货币奇遇奖励实际写入背包");

const ev3 = handle("Game", "onlineEvent", { name: "福利院" });
assert(ev3.code === 0 && Number(g.奇遇.事件.id) === 3, "福利院命中奇遇 3 修女馈赠");
const gold0 = Number(g.背包.find(x => x["类型"] === "货币" && x.id === "3")?.数量 || 0);
const rw3 = handle("Game", "rewardOnlineEvent", { id: 3 });
assert(rw3.code === 0 && rw3.奖励[0].id === "7", "修女馈赠发放 消耗品,7,1");
assert(gold0 === 99999999 && Array.isArray(rw3.扣减) && rw3.扣减.some(x => x["类型"] === "货币" && x.id === "3" && Number(x.数量) === 1000),
  "修女馈赠按真源记 1000 金币扣减（体验层货币仍锁定 99999999）", JSON.stringify(rw3.扣减));

// 单天限制次数 1：已领过的奇遇 1 当日不再出现
for (let i = 0; i < 20; i++) handle("Game", "onlineEvent", { name: "冒险界面" });
assert(!g.奇遇.事件 || Number(g.奇遇.事件.id) !== 1, "单天限制次数生效，奇遇 1 不重复触发");

// ===== 晶石迷宫真源状态机 =====
const info = handle("Maze", "getinfo", {});
assert(info.code === 0 && info.maze_info && info.maze_info["爬塔"] && info.maze_info.支援信息 && info.maze_info.战斗状态,
  "getinfo 返回动态 maze_info 与真元说明字段");
assert(info.maze_sps_cd === 112319, "maze_sps_cd 对齐原服样本", info.maze_sps_cd);

const enter1 = handle("Maze", "incrementLayer", {});
assert(enter1.code === 0 && g.迷宫["爬塔"].已进入 === true && Number(g.迷宫["爬塔"].当前层) === 1,
  "首次进入迷宫，当前层 1 且已进入", JSON.stringify(enter1.maze_increment_layer));
const enter2 = handle("Maze", "incrementLayer", {});
assert(Number(g.迷宫["爬塔"].当前层) === 2 && Number(g.迷宫["爬塔"].历史最高层) === 2,
  "再次 incrementLayer 推进到第 2 层并记录历史最高层");

const team = handle("Maze", "setTeam", { team_data: { 英雄列表: [g.英雄[0].id] } });
assert(team.code === 0 && team.maze_team && team.maze_team.结果 === true
  && g.迷宫["爬塔"].队伍.英雄列表[0] === g.英雄[0].id, "setTeam 写入迷宫队伍并回执");

const badRoute = handle("Maze", "chooseRoute", { area: "不存在的地区" });
assert(badRoute.code === -1 && badRoute.msg === "无效的地区", "无效地区返回原服条件码");
const route = handle("Maze", "chooseRoute", { area: "山间" });
assert(route.code === 0 && route.result === true && g.迷宫["爬塔"].当前地区 === "山间",
  "chooseRoute 按搜索概率表地区校验并写入当前地区");

const search = handle("Maze", "search", { area: "山间" });
const mountainRows = sys["data_晶石迷宫_搜索概率"].filter(x => x["地区"] === "山间");
assert(search.code === 0 && Array.isArray(search.maze_search) && search.maze_search.length === mountainRows.length,
  "search 按 data_晶石迷宫_搜索概率 真源生成搜索条目", `${search.maze_search.length}/${mountainRows.length}`);
assert(search.maze_search[0]["收集概率"] !== undefined && search.maze_search[0]["物品id"] !== undefined,
  "搜索条目含 UIMazeResult 所需字段");
assert(g.迷宫.搜索已生成 === true && g.迷宫.已搜索里程.length > 0, "搜索状态与里程写入存档");

const satiety0 = Number(g.迷宫["爬塔"].饱食度);
const col = handle("Maze", "collect", { item_index: 0 });
assert(col.code === 0 && col.maze_collect && col.maze_collect.success === true,
  "collect 按收集概率判定成功", JSON.stringify(col.maze_collect));
assert(Number(g.迷宫["爬塔"].饱食度) < satiety0 && g.迷宫.迷宫背包.length > 0 && Number(g.迷宫.迷宫负重) > 0,
  "采集扣除饱食度并写入迷宫背包与负重");
const badCol = handle("Maze", "collect", { item_index: 99 });
assert(badCol.code === -1 && badCol.msg === "物品不存在", "不存在的采集索引返回原服条件码");

const noTorch = handle("Maze", "useTorch", { count: 1 });
assert(noTorch.code === -1 && noTorch.msg === "火把不足", "无火把时拒绝使用");
g.迷宫.迷宫背包.push({ id: "33", 类型: "消耗品", 物品名称: "火把", 物品id: "消耗品,33,1", 数量: 2 });
const torch = handle("Maze", "useTorch", { count: 1 });
assert(torch.code === 0 && torch.result === "success" && Number(torch.torch_count) === 1 && Number(g.迷宫.火把增益) === 1,
  "useTorch 扣除背包火把并累加增益");

// 篝火合成：配方 id=1 消耗品,31,1 = 材料,1 + 材料,1
g.迷宫.迷宫背包.push({ id: "1", 类型: "材料", 物品名称: "木材", 物品id: "材料,1", 数量: 2 });
const syn = handle("Maze", "synthesis", { area: "篝火", slots: ["材料,1", "材料,1"] });
assert(syn.code === 0 && syn.maze_synthesis && syn.maze_synthesis.结果 === true
  && syn.maze_synthesis.物品.id === "31", "synthesis 按 data_晶石迷宫_合成公式 产出猪扒", JSON.stringify(syn.maze_synthesis));
assert(g.迷宫.合成.篝火.累计次数 === 1, "合成台累计次数写入存档");

g.迷宫["爬塔"].当前事件 = null;
const noEv = handle("Maze", "submitEvent", {});
assert(noEv.code === -1 && noEv.msg === "当前没有可提交的事件", "无事件时 submitEvent 返回原服条件码");
const evReward = sys["data_晶石迷宫_事件"].find(x => x["类型"] === "奖励" && x["事件基础获得"]);
g.迷宫["爬塔"].当前事件 = evReward;
const sub = handle("Maze", "submitEvent", {});
assert(sub.code === 0 && sub.result === true && sub.data && sub.奖励.length >= 2
  && g.迷宫["爬塔"].当前事件 === null,
  "submitEvent 按事件基础获得发奖并清空当前事件", JSON.stringify(sub.奖励));
const evBuff = sys["data_晶石迷宫_事件"].find(x => x["类型"] === "buff");
g.迷宫["爬塔"].当前事件 = evBuff;
const subFight = handle("Maze", "submitEvent", {});
assert(subFight.code === 0 && subFight.需要战斗 === true && g.迷宫["爬塔"].当前状态 === "待战斗",
  "buff 事件按分支效果进入待战斗状态");

const noEnemy = handle("Maze", "battleResult", {});
assert(noEnemy.code === -1 && noEnemy.msg === "缺少敌人数据", "battleResult 缺少敌人返回原服条件码");
const bres = handle("Maze", "battleResult", { enemy_data: [{ id: 1 }] });
assert(bres.code === 0 && bres.maze_battle_result && bres.maze_battle_result.rewards.length >= 2,
  "battleResult 按层级倍率表发放真实奖励", JSON.stringify(bres.maze_battle_result.rewards));
assert(bres.maze_battle_result.rewards.some(x => x["类型"] === "货币" && x.id === "6" && Number(x.数量) === 8),
  "普通层奖励含 货币,6,8,1");

const shop = handle("Maze", "soulShopList", {});
assert(shop.code === 0 && Array.isArray(shop.maze_soul_shop) && shop.maze_soul_shop.length === 10,
  "soulShopList 返回原服 10 条魂灵行商商品", shop.maze_soul_shop.length);
const goldBefore = Number(g.背包.find(x => x["类型"] === "货币" && x.id === "3")?.数量 || 0);
const buy = handle("Maze", "soulShopBuy", { id: "7", count: 1 });
assert(buy.code === 0 && buy.maze_soul_shop_buy && buy.maze_soul_shop_buy.结果 === true,
  "soulShopBuy 购买火把成功");
assert(goldBefore === 99999999 && Array.isArray(buy.扣减) && buy.扣减.some(x => x["类型"] === "货币" && x.id === "3" && Number(x.数量) === 2500),
  "魂灵行商按商品类型记 2500 金币扣减（体验层货币仍锁定 99999999）");
assert(buy.maze_soul_shop.find(x => x.id === "7")["今日已购"] === 1, "商品今日已购计数更新");

// 重启后奇遇今日次数与迷宫最高层保留
S.save();
const saved = JSON.parse(store.mfkwg_offline_save_v1);
boot(saved, 0);
assert(Number(S.state.gdata.迷宫["爬塔"].历史最高层) === 2, "重启后迷宫历史最高层保留");
assert(S.state.extra["奇遇次数"] && Number(S.state.extra["奇遇次数"]["1"]) === 1, "重启后奇遇单天计数保留");

const rst = handle("Maze", "reset", {});
assert(rst.code === 0 && rst.result === "success" && g.迷宫.迷宫背包.length === 0
  && g.迷宫["爬塔"].当前状态 === "待选路", "reset 清空迷宫临时进度");

console.log("meeting/maze PASS", pass);
