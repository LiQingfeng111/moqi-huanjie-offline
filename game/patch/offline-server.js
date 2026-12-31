/* ==========================================================================
 * 魔法祈幻界 — 单机离线服务端（内嵌于客户端 JS，无需任何外部网络）
 * 由 REA 逆向重建，协议与原版 WebSocket 完全一致：
 *   请求: {"server":..., "action":..., "data":..., "sign":...}
 *   响应: Base64(zlib.deflate(JSON))，由 xfx.GToolset.socketDecode 解码
 * 数值真源: game/data/sysdata.json（原服 68 张配置表）
 * ========================================================================== */
(function () {
  "use strict";

  var SYSDATA = window.OFFLINE_SYSDATA;
  var INITIAL = window.OFFLINE_INITIAL_STATE;
  var SAMPLES = (window.OFFLINE_ACTION_SAMPLES && window.OFFLINE_ACTION_SAMPLES.actions) || {};
  var SAVE_KEY = "mfkwg_offline_save_v1";
  // 单机体验模式：所有货币锁定为 99999999，便于逐项实测商城/抽卡/扩建等付费入口
  var TEST_CURRENCY = 99999999;
  var _uidSeq = 0; // 英雄实例全局递增序号，保证不同星级/重复角色实例 id 永不碰撞

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function now() { return Math.floor(Date.now() / 1000); }
  function rand(n) { return Math.floor(Math.random() * n); }
  function num(v, d) { var n = parseInt(v, 10); return isNaN(n) ? (d || 0) : n; }
  function localDate(d) {
    d = d || new Date();
    function pad(n) { return n < 10 ? "0" + n : String(n); }
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }
  function todayStr() { return localDate(); }
  function weekKeyOf(d) {
    d = d || new Date();
    var mon = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
    return localDate(mon);
  }

  function topUpCurrencies(g) {
    if (!g || !g.背包) return;
    var money = (SYSDATA && SYSDATA["data_物品_货币商品"]) || [];
    for (var i = 0; i < money.length; i++) {
      var def = money[i];
      if (def["物品类型"] !== "货币") continue;
      var id = String(def.id), name = def["物品名称"] || ("货币" + id), found = null;
      for (var j = 0; j < g.背包.length; j++)
        if (String(g.背包[j].id) === id && g.背包[j]["类型"] === "货币") { found = g.背包[j]; break; }
      if (found) found["数量"] = TEST_CURRENCY;
      else g.背包.push({ id: id, "类型": "货币", "名称": name, "数量": TEST_CURRENCY });
    }
  }

  // 单机测试便利：原服开局背包仅有货币，补 8 张竞技场挑战券、8 张招募单抽券、8 个孵化加速道具；
  // 启用原版自带 gdata.资料.白名单=1 测试开关，免去先通关 3-4 才能进竞技场的前置门槛；
  // 将普通关卡ID 最低提到 7（只升不降，保留玩家后续推图进度），开放商店街/珍宝阁的 1-5 门槛
  function ensureTestItems(g) {
    if (!g) return;
    if (g.资料) {
      g.资料.白名单 = 1;
      if (num(g.资料.普通关卡ID, 1) < 7) g.资料.普通关卡ID = 7;
    }
    if (!g.背包) return;
    var has = {};
    for (var i = 0; i < g.背包.length; i++)
      if (g.背包[i]["类型"] === "消耗品") has[String(g.背包[i].id)] = true;
    if (!has["8"]) g.背包.push({ id: "8", "类型": "消耗品", "名称": "竞技场挑战券", "数量": 8 });
    if (!has["7"]) g.背包.push({ id: "7", "类型": "消耗品", "名称": "单抽券", "数量": 8 });
    if (!has["16"]) g.背包.push({ id: "16", "类型": "消耗品", "名称": "孵化加速道具", "数量": 8 });
    // 单机体验层：幼儿园初始未建造，直接开放 1 号床位以便抽到的宝宝可立即孵化
    if (g.魔女幼儿园 && Array.isArray(g.魔女幼儿园.床位) && g.魔女幼儿园.床位.length) {
      if (num(g.魔女幼儿园.阶段) < 1) g.魔女幼儿园.阶段 = 1;
      if (num(g.魔女幼儿园.床位[0].状态) === -1) g.魔女幼儿园.床位[0].状态 = 0;
    }
    ensureStarterHeroes(g);
  }

  // 客户端 xfx.Main.beginerIsDone(title) 以 gdata.引导[t].title 判断「该章节剧情是否已看过」。
  // checkbeginer 会据此在关卡前触发 showGuide(title) 播放剧情，播完由 CPlayer.finishGuide 写入标记。
  // 因此绝不能批量预填全部章节（会让所有剧情消失），只能逐章标记：
  //   - 正常看完剧情：Player.finishGuide 写对应章节；
  //   - 玩家点「跳过引导」：只标记当前 GNewPlayerGuide.step 这一章，其余剧情保持原版可播。
  // 兼容旧存档里曾被写成字符串或曾被一次性预填的引导项。
  var GUIDE_TITLES = [
    "序章第一部分", "序章第二部分", "序章第三部分", "序章第四部分",
    "第一章第一部分", "第一章第二部分", "第一章第三部分", "第一章第四部分", "第一章第五部分",
    "第一章第六部分", "第一章第七部分", "第一章第八部分", "第一章第九部分", "第一章第十部分",
    "第一章第十一部分", "第一章第十二部分", "第一章第十三部分",
    "第二章第一部分", "第二章第二部分", "第二章第三部分", "第二章第四部分", "第二章第五部分",
    "第二章第六部分", "第二章第七部分", "第二章第八部分", "第二章第九部分", "第二章第十部分", "第二章第十一部分",
    "第三章第一部分", "第三章第二部分", "第三章第三部分", "第三章第四部分", "第三章第五部分",
    "第三章第六部分", "第三章第七部分", "第三章第八部分", "第三章第九部分", "第三章第十部分",
    "第三章第十一部分", "第三章第十二部分",
    "第四章第一部分", "第四章第二部分", "第四章第三部分", "第四章第四部分", "第四章第五部分",
    "第四章第六部分", "第四章第七部分", "第四章第八部分", "第四章第九部分", "第四章第十部分",
    "第四章第十一部分", "第四章第十二部分",
    "新手引导3", "幼儿园扩建",
    "汉服姐姐1", "汉服姐姐2", "汉服姐姐3", "小胖子1", "小胖子2", "小胖子3",
    "老奶奶1", "老奶奶2", "老奶奶3", "老爷爷1", "老爷爷2", "老爷爷3",
    "卫兵1", "卫兵2", "卫兵3", "修女1", "修女2", "修女3"
  ];
  function normalizeGuideArray(g) {
    if (!g || !Array.isArray(g.引导)) return;
    for (var i = 0; i < g.引导.length; i++) {
      var it = g.引导[i];
      if (typeof it === "string") g.引导[i] = { title: it };
    }
  }
  function markGuideTitle(g, title) {
    if (!g || !title) return;
    title = String(title);
    if (!Array.isArray(g.引导)) g.引导 = [];
    normalizeGuideArray(g);
    for (var i = 0; i < g.引导.length; i++)
      if (g.引导[i] && g.引导[i].title === title) return;
    g.引导.push({ title: title });
  }

  // 原服 gdata.英雄 是英雄实例表：同一 英雄id 可拥有多个独立实例（各自唯一 id），
  // 用于「一键合体」升星（消耗同角色素材增加合体值）与派遣；绝不能按 英雄id 去重。
  // gdata.已拥有英雄 仅用于头像/图鉴解锁判定（客户端按头像名称比对），按名称去重即可。
  function addHeroInstance(g, id) {
    var h = makeHero(id);
    g.英雄.push(h);
    if (Array.isArray(g.已拥有英雄) && g.已拥有英雄.indexOf(h.英雄id) < 0)
      g.已拥有英雄.push(h.英雄id);
    return h;
  }
  // 单机体验层：原服开局 gdata.英雄 为空，需走完新手引导抽卡+幼儿园孵化才有第一个角色；
  // 离线单机直接预置新手基础阵容（由 data_字典「新手金币抽卡英雄ID」=1 露丝领衔），
  // 并编入 1/5/6 队，保证进游戏即可在「魔女仓库」看到角色、编队与出战。
  function ensureStarterHeroes(g) {
    if (!g || !Array.isArray(g.英雄) || g.英雄.length > 0) return;
    var starter = [dictValue("新手金币抽卡英雄ID", "1"), "3", "2"];
    var ids = [];
    for (var i = 0; i < starter.length; i++) {
      if (!row("data_角色", starter[i]) || !row("data_物品_宝宝", starter[i])) continue;
      var h = addHeroInstance(g, starter[i]);
      ids.push(h.id);
    }
    if (!ids.length) return;
    g.队伍 = Array.isArray(g.队伍) ? g.队伍 : [];
    var lineup = [ids[0], ids[1] || 0, ids[2] || 0, 0, 0];
    // 只编入 1 队：旧版 1~6 队全填同一批实例，CHero.isHeroFighting 遍历 1~4 队，
    // 导致新手英雄被误判「已上阵」而无法派遣/合体/温泉，也造成队列展示重复吞并。
    if (!g.队伍[1] || !g.队伍[1].length) g.队伍[1] = clone(lineup);
    for (var t = 2; t <= 6; t++) if (!Array.isArray(g.队伍[t])) g.队伍[t] = [0, 0, 0, 0, 0];
    if (g.资料 && num(g.资料.出击队伍, 0) < 1) g.资料.出击队伍 = 1;
  }

  // 从旧存档最大实例序号续接，避免重载后 _uidSeq 归零造成新英雄与存档实例 id 碰撞
  function seedUidSeq(list) {
    if (!Array.isArray(list)) return;
    for (var i = 0; i < list.length; i++) {
      var m = String((list[i] && list[i].id) || "").match(/_([0-9]+)(?:_[0-9a-f]+)?$/);
      if (m) _uidSeq = Math.max(_uidSeq, num(m[1]));
    }
  }
  function loadState() {
    try {
      var raw = (typeof cc !== "undefined" && cc.sys && cc.sys.localStorage) ? cc.sys.localStorage.getItem(SAVE_KEY) : null;
      if (raw) {
        var s = JSON.parse(raw);
        if (s && s.gdata && s.gdata.资料) {
          s.extra = s.extra || {};
          seedUidSeq(s.gdata.英雄);
          normalizeHeroes(s.gdata);
          normalizeGuideArray(s.gdata);
          // r4 曾一次性预填 72 个章节标记导致全部剧情消失；对这类旧存档做一次清理，
          // 保留英雄/关卡/背包进度，只把引导标记重置为「未看过」，让剧情按原版逐章播放。
          if (!s.extra.guide_restored_v5 && Array.isArray(s.gdata.引导) && s.gdata.引导.length >= 60) {
            s.gdata.引导 = [];
            s.extra.guide_restored_v5 = 1;
          }
          topUpCurrencies(s.gdata);
          return s;
        }
      }
    } catch (e) {}
    var fresh = {
      gdata: clone(INITIAL.gdata),
      task_list: clone(INITIAL.task_list),
      branch_list: clone(INITIAL.branch_list),
      friend_list: clone(INITIAL.friend_list),
      activity_list: clone(INITIAL.activity_list),
      extra: {},
      account: { id: 1, account: "offline", last_login_serverid: 1, platform: "beta", idcard: "11010119900101001X", name: "院长大人" }
    };
    // 初始存档取自原服探测快照，其短周期计数视为当前周期基线；
    // 后续跨日/周一/跨月时由 rotateCounters 按自然日/周一/自然月清零。
    var ds0 = todayStr();
    fresh.extra.counter_day = ds0;
    fresh.extra.counter_week = weekKeyOf();
    fresh.extra.counter_month = ds0.slice(0, 7);
    topUpCurrencies(fresh.gdata);
    ensureTestItems(fresh.gdata);
    return fresh;
  }

  var S = loadState();
  var X = S.extra;
  X.guide_restored_v5 = 1;
  var _lastSaved = "";
  var _pending = 0;
  function saveState() {
    try {
      if (typeof cc !== "undefined" && cc.sys && cc.sys.localStorage) {
        var txt = JSON.stringify(S);
        if (txt === _lastSaved) return;
        cc.sys.localStorage.setItem(SAVE_KEY, txt);
        _lastSaved = txt;
      }
    } catch (e) { console.error("[offline-save] " + e); }
  }
  // 客户端 window.gdata 是每次响应后被 Object.keys 覆盖的运行时真源；
  // 无在途请求时把它同步回本地存档，避免客户端本地变更（剧情标记/关卡/设置/孵化）丢失。
  // 每次请求响应后都会立即调用 flushSave，再以 250ms 高频兜底，做到「每一个操作即落盘」。
  var _lastClientGdata = "";
  function syncFromClientAndSave() {
    if (_pending > 0) return;
    if (typeof window === "undefined" || !window.gdata || !window.gdata.资料) return;
    try {
      var txt = JSON.stringify(window.gdata, function (k, v) { return k === "basedata" ? undefined : v; });
      if (txt === _lastClientGdata) return;
      _lastClientGdata = txt;
      S.gdata = JSON.parse(txt);
      normalizeGuideArray(S.gdata);
      topUpCurrencies(S.gdata);
      ensureTestItems(S.gdata);
      saveState();
    } catch (e) { console.error("[offline-save sync] " + e); }
  }
  function flushSave() {
    saveState();
    syncFromClientAndSave();
    saveState();
  }

  function findTable(name) { return (SYSDATA && SYSDATA[name]) || []; }
  function bagItem(id, type) {
    var g = S.gdata;
    // 指定了类型就必须严格同类型匹配：宝宝/货币/消耗品会共用 1~15 的 id 段
    if (type) {
      for (var i = 0; i < g.背包.length; i++)
        if (String(g.背包[i].id) === String(id) && g.背包[i]["类型"] === type) return g.背包[i];
      return null;
    }
    for (var j = 0; j < g.背包.length; j++)
      if (String(g.背包[j].id) === String(id)) return g.背包[j];
    return null;
  }
  function itemNameOf(id, type) {
    if (type === "货币" || type === "金币") {
      var money = findTable("data_物品_货币商品");
      for (var m = 0; m < money.length; m++)
        if (String(money[m].id) === String(id) && money[m]["物品类型"] === "货币")
          return money[m]["物品名称"] || ("货币" + id);
      return String(id) === "3" ? "金币" : (String(id) === "4" ? "虹石" : ("货币" + id));
    }
    var tables = ["data_物品_道具", "data_物品_货币商品", "data_物品_材料", "data_物品_装备", "data_物品_精魂", "data_物品_宝宝"];
    for (var t = 0; t < tables.length; t++) {
      var arr = findTable(tables[t]);
      for (var j = 0; j < arr.length; j++)
        if (String(arr[j].id) === String(id)) return arr[j]["物品名称"] || arr[j]["名称"] || ("奖励" + id);
    }
    return "奖励" + id;
  }
  function addBag(id, count, type, name) {
    var it = bagItem(id, type);
    if (it) { it.数量 = num(it.数量) + count; }
    else {
      var def = null;
      var tables = ["data_物品_道具", "data_物品_货币商品", "data_物品_材料", "data_物品_装备", "data_物品_精魂", "data_物品_宝宝"];
      for (var t = 0; t < tables.length && !def; t++) {
        var arr = findTable(tables[t]);
        for (var j = 0; j < arr.length; j++)
          if (String(arr[j].id) === String(id)) { def = arr[j]; break; }
      }
      S.gdata.背包.push({
        id: String(id),
        类型: type || (def && def.类型) || "道具",
        名称: name || (def && (def.物品名称 || def.名称)) || ("物品" + id),
        数量: count
      });
    }
  }
  function accountLevelRow(lv) {
    var tbl = findTable("data_账号_等级");
    for (var i = 0; i < tbl.length; i++)
      if (num(tbl[i].帐号等级, i + 1) === num(lv)) return tbl[i];
    return null;
  }
  function addExp(amount) {
    var p = S.gdata.资料;
    p.经验 = num(p.经验) + num(amount);
    var lv = num(p.等级, 1);
    var rowData = accountLevelRow(lv);
    // 真源字段为「升级所需经验」（data_账号_等级），旧实现误读「升级经验」导致阈值退化为 100 万，
    // 经验条满却永远不升级；每跨一级扣除该级所需经验并同步体力上限。
    while (rowData && num(p.经验) >= num(rowData.升级所需经验, 1000000)) {
      p.经验 -= num(rowData.升级所需经验, 1000000);
      lv++;
      rowData = accountLevelRow(lv);
      if (!rowData) { p.经验 = 0; break; }
      if (rowData.体力上限 !== undefined && rowData.体力上限 !== null)
        p.体力上限 = String(num(rowData.体力上限, num(p.体力上限, 20)));
    }
    p.等级 = lv;
  }
  // 关卡表 data_关卡 的真实奖励格式：
  //   获得金币   = "货币,3,24"
  //   获得物品装备 = "装备,array(1,9,14),1,1"        （array 内随机取一件，末位为概率）
  //   获得物品道具 = "消耗品,15,1,0.4/消耗品,1,1,0.36/..."（按概率抽取一项）
  //   一/二/三星通关奖励 = "装备,1,1"
  function parseGateDrop(str) {
    if (!str || str === "null") return [];
    var groups = String(str).split("/"), out = [];
    for (var i = 0; i < groups.length; i++) {
      // array(1,9,14) 内含逗号，先临时折叠再按逗号切分，否则 id/数量/概率全部错位
      var clean = groups[i].replace(/array\(([^)]*)\)/g, function (m, inner) {
        return "array(" + String(inner).split(",").join("~") + ")";
      });
      var p = clean.split(",");
      if (p.length < 3) continue;
      var kind = p[0], idRaw = String(p[1]).trim().replace(/~/g, ","), cnt = num(p[2], 1);
      var prob = p.length >= 4 ? parseFloat(p[3]) : 1;
      if (isNaN(prob)) prob = 1;
      var ids = [idRaw], m = /^array\((.*)\)$/.exec(idRaw);
      if (m) ids = m[1].split(",").map(function (x) { return String(x).trim(); });
      out.push({ 类型: kind, ids: ids, 数量: cnt, 概率: prob });
    }
    return out;
  }
  function rollGateDrop(str, list) {
    var drops = parseGateDrop(str);
    if (!drops.length) return;
    var total = 0;
    for (var i = 0; i < drops.length; i++) total += Math.max(0, drops[i].概率);
    if (total <= 0) return;
    var pick = drops.length === 1 && drops[0].概率 >= 1 ? drops[0] : null;
    if (!pick) {
      var roll = Math.random() * total, acc = 0;
      for (i = 0; i < drops.length; i++) {
        acc += Math.max(0, drops[i].概率);
        if (roll < acc) { pick = drops[i]; break; }
      }
    }
    if (!pick) return;
    var id = pick.ids[rand(pick.ids.length)];
    var name = itemNameOf(id, pick.类型);
    addBag(id, pick.数量, pick.类型, name);
    list.push({ 类型: pick.类型, id: String(id), 名称: name, 数量: pick.数量 });
  }
  function gateRewards(st, star) {
    var list = [];
    var coins = String(st["获得金币"] || "").split(",");
    var coin = coins.length >= 3 ? num(coins[2]) : 0;
    if (coin > 0) {
      addBag("3", coin, "货币", "金币");
      list.push({ 类型: "货币", id: "3", 名称: "金币", 数量: coin });
    }
    var accExp = num(st["账号获得经验"]);
    if (accExp > 0) {
      addExp(accExp);
      list.push({ 类型: "经验", id: "1", 名称: "经验", 数量: accExp });
    }
    // 角色经验按实例发给出战英雄，客户端 UIIcon 用 id 调 CHero.getHerodata 播放升级动画
    var heroExp = num(st["角色获得经验"]);
    if (heroExp > 0) {
      var team = (S.gdata.队伍 && S.gdata.队伍[num(S.gdata.资料.出击队伍, 1)]) || [];
      var alive = [];
      for (var i = 0; i < team.length; i++) {
        var h = heroById(team[i]);
        if (h) alive.push(h);
      }
      if (!alive.length) alive = S.gdata.英雄.slice(0, 5);
      for (i = 0; i < alive.length; i++) {
        var h2 = alive[i], oldLv = num(h2.等级, 1), lv = oldLv;
        h2.经验 = num(h2.经验) + heroExp;
        var need = num(row("data_角色_等级消耗", lv, "角色等级") && row("data_角色_等级消耗", lv, "角色等级")["升级所需经验"], 100);
        while (lv < 100 && need > 0 && h2.经验 >= need) {
          h2.经验 -= need; lv++;
          var rowLv = row("data_角色_等级消耗", lv, "角色等级");
          need = num(rowLv && rowLv["升级所需经验"], 100);
        }
        h2.等级 = lv;
        list.push({ 类型: "魔女经验", id: h2.id, 名称: h2.名称, 数量: heroExp, 原等级: oldLv, 等级: lv });
      }
    }
    rollGateDrop(st["获得物品装备"], list);
    rollGateDrop(st["获得物品道具"], list);
    rollGateDrop(st["获得角色碎片"], list);
    var starKeys = ["一星通关奖励", "二星通关奖励", "三星通关奖励"];
    for (var s = 1; s <= Math.min(3, Math.max(1, num(star, 1))); s++) rollGateDrop(st[starKeys[s - 1]], list);
    return list;
  }

  // 核心玩法：抽卡
  // 原服真源：抽卡奖励是「宝宝」物品（类型=宝宝、id=角色id），进入 gdata.背包，
  // 再由玩家在幼儿园 train → baobaoGrowup 孵化成 gdata.英雄；
  // 客户端 UIIcon.showData / UIReward.onBind 也只对 类型=="宝宝" 设置宝宝头像框与三星特效。
  function dictEntry(name) {
    var arr = rows("data_字典");
    for (var i = 0; i < arr.length; i++) if (arr[i].dict_name === name) return arr[i];
    return null;
  }
  function dictValue(name, def) {
    var e = dictEntry(name);
    return e ? e.dict_value : def;
  }
  function drawCost(pool, times) {
    var arr = rows("data_抽卡_消耗"), def = null;
    for (var i = 0; i < arr.length; i++)
      if (arr[i]["卡池"] === pool && num(arr[i]["次数"]) === times) { def = arr[i]; break; }
    if (!def) return { currency: pool === "福利院" ? "3" : "4", count: (pool === "福利院" ? 200 : 148) * times };
    var c = parseReward(def["消耗"]);
    return { currency: c.length ? String(c[0].id) : "3", count: c.length ? num(c[0].数量) : 0 };
  }
  // 当期 UP 限定角色真源：data_字典「抽卡概率up保底」=10（茜蒂恩），
  // 并与 data_抽卡 中「概率up池」星级 3 的「概率up角色」字段交叉校验。
  function upHeroId() {
    var hid = String(dictValue("抽卡概率up保底", "10"));
    var pool = rows("data_抽卡").filter(function (x) { return x["卡池"] === "概率up池" && num(x.星级) === 3; })[0];
    if (pool && pool["概率up角色"]) {
      var list = parseReward(pool["概率up角色"]);
      if (list.length && row("data_角色", list[0].id)) hid = String(list[0].id);
    }
    if (!row("data_角色", hid) || !row("data_物品_宝宝", hid)) hid = "10";
    return hid;
  }
  function heroUnlocked(id) {
    var h = row("data_角色", id);
    return !!(h && row("data_物品_宝宝", id) && h.主动技能 && h.被动技能
      && num(h.卡池解锁关卡, 9999) <= num(S.gdata.资料.普通关卡ID, 1));
  }
  // data_抽卡.卡池角色 格式为 "角色,8;角色,9;角色,10,0.5;角色,14;"（第 3 列是池内权重/占比，非数量）
  function parsePoolMembers(str) {
    var out = [];
    if (!str) return out;
    var parts = String(str).split(/[;|]/);
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i].split(",");
      if (p.length >= 2 && p[1] !== "") {
        var w = p.length >= 3 ? parseFloat(p[2]) : 1;
        out.push({ id: String(p[1]), 权重: (isNaN(w) || w <= 0) ? 1 : w });
      }
    }
    return out;
  }
  function pickWeighted(ids, weights) {
    var total = 0, i;
    for (i = 0; i < ids.length; i++) total += Math.max(0, weights && weights[i] !== undefined ? weights[i] : 1);
    if (total <= 0) return ids.length ? ids[rand(ids.length)] : null;
    var roll = rand(total), acc = 0;
    for (i = 0; i < ids.length; i++) {
      acc += Math.max(0, weights && weights[i] !== undefined ? weights[i] : 1);
      if (roll < acc) return ids[i];
    }
    return ids[ids.length - 1];
  }
  // 招募概率真源（data_提示 101/102/103 + data_抽卡）：
  //  1. 概率列按「本轮保底第 N 次」= 抽卡没三星.总计 + 1 取（1-10 / 11-20 / 21-30 / 31-38），
  //     而不是按「当日召唤次数」；旧实现导致概率档位完全错位。
  //  2. 39 次未出 3 星必得 3 星；若「下轮保底up」=1 则必得活动角色。
  //  3. 活动池 3 星档中活动角色独占 50%，其余三星角色均分剩余 50%（卡池角色第 3 列权重 0.5）。
  //  4. 十连必出 2 星或以上（由 gacha 对第 10 抽传 minStar=2 保证）。
  function drawHeroId(poolName, minStar) {
    var poolRows = rows("data_抽卡").filter(function (x) { return x["卡池"] === poolName; });
    var pityMax = num(dictValue("抽卡概率up保底次数", "39"), 39);
    var no3 = num(S.gdata.统计["抽卡没三星"] && S.gdata.统计["抽卡没三星"].总计, 0);
    var step = no3 + 1;
    var col = step <= 10 ? "概率1-10" : step <= 20 ? "概率11-20" : step <= 30 ? "概率21-30" : "概率31-38";
    var chosen = null, i, total = 0;
    if (step >= pityMax) {
      var threeStars = poolRows.filter(function (x) { return num(x.星级) >= 3; });
      chosen = threeStars.length ? threeStars[0] : poolRows[0];
    } else {
      for (i = 0; i < poolRows.length; i++) total += num(poolRows[i][col]);
      if (total > 0) {
        var roll = rand(total), acc = 0;
        for (i = 0; i < poolRows.length; i++) {
          acc += num(poolRows[i][col]);
          if (roll < acc) { chosen = poolRows[i]; break; }
        }
      }
      if (!chosen) chosen = poolRows[poolRows.length - 1];
    }
    if (minStar >= 2 && chosen && num(chosen.星级) < minStar) {
      var two = poolRows.filter(function (x) { return num(x.星级) === 2; })[0];
      if (two) chosen = two;
    }
    var up = upHeroId(), hid = null;
    var isUpPool = poolName === "概率up池";
    var forceNextUp = num(S.gdata.统计["下轮保底up"] && S.gdata.统计["下轮保底up"].总计, 0) >= 1;
    if (chosen && isUpPool && num(chosen.星级) === 3) {
      if (forceNextUp && step >= pityMax) hid = up;
      else if (Math.random() < 0.5) hid = up;
      else {
        var others = parsePoolMembers(chosen["卡池角色"] || "").map(function (x) { return x.id; })
          .filter(function (id) { return id !== up; });
        hid = others.length ? others[rand(others.length)] : up;
      }
    }
    if (!hid && chosen) {
      var raw = parsePoolMembers(chosen["卡池角色"] || "");
      if (!raw.length) raw = parsePoolMembers(chosen["保底100次没出货必定获得"] || "");
      var ids = raw.map(function (x) { return x.id; });
      var weights = raw.map(function (x) { return x.权重; });
      var valid = [], validW = [];
      for (i = 0; i < ids.length; i++)
        if (heroUnlocked(ids[i])) { valid.push(ids[i]); validW.push(weights[i]); }
      hid = valid.length ? pickWeighted(valid, validW) : pickWeighted(ids, weights);
    }
    if (!hid || !heroUnlocked(hid)) {
      var fallback = rows("data_角色").filter(function (h) { return heroUnlocked(String(h.id)); })
        .map(function (h) { return String(h.id); });
      hid = fallback.length ? fallback[rand(fallback.length)] : "1";
    }
    return hid;
  }
  function gacha(times, currency, mode) {
    var n = Math.max(1, Math.min(10, num(times, 1)));
    if (mode === "up") n = 1; // 招募令每期限 1 次，直接获得当期 UP
    var upTag = dictEntry("抽卡概率up") ? dictEntry("抽卡概率up").dict_param : "";
    if (mode === "up" && num(S.gdata.统计["招募令获得" + upTag] && S.gdata.统计["招募令获得" + upTag].总计, 0) > 0)
      return { code: -1, msg: "本期限招募令已获得" };
    var drawCnt = S.gdata.统计["召唤角色"] || {};
    if (mode !== "up") {
      if (num(drawCnt.日, 0) >= 30) return { code: -1, msg: "本日抽取次数已达上限" };
      if (num(drawCnt.周, 0) >= 490) return { code: -1, msg: "本周召唤已达上限" };
    }
    var poolName = mode === "up" ? "概率up池"
      : (currency === "diamond" ? (dictValue("抽卡概率up", "1") === "1" ? "概率up池" : "常规虹石池") : "金币卡池");
    var cost = mode === "up" ? { currency: "7", count: 0 }
      : drawCost(currency === "diamond" ? "圣殿堂" : "福利院", n);
    var rewards = [], deducted = [], pityMax = num(dictValue("抽卡概率up保底次数", "39"), 39);
    var up = upHeroId(), gotTwoPlus = false;
    for (var k = 0; k < n; k++) {
      var minStar = 0;
      if (n === 10 && k === 9 && !gotTwoPlus) minStar = 2; // 十连必出 2 星及以上
      var hid = mode === "up" ? up : drawHeroId(poolName, minStar);
      var def = row("data_角色", hid) || {};
      var baby = row("data_物品_宝宝", hid) || { id: hid, 物品名称: (def.名称 || "魔法使") + " 宝宝" };
      var star = num(def.星级, 1);
      if (star >= 2) gotTwoPlus = true;
      rewards.push({ 类型: "宝宝", id: hid, 名称: baby.物品名称, 数量: 1 });
      addBag(hid, 1, "宝宝", baby.物品名称);
      // 单机体验层：抽中即同步登记为英雄，打开「魔女仓库」立刻可见、可直接编队出战；
      // 每次抽卡都生成独立英雄实例（允许重复角色），背包中的宝宝仍按原服流程保留，可在幼儿园继续孵化。
      addHeroInstance(S.gdata, hid);
      bumpCounter("召唤角色", 1);
      bumpCounter("获取宝宝", 1);
      bumpCounter("获得" + baby.物品名称, 1);
      var no3 = num(S.gdata.统计["抽卡没三星"] && S.gdata.统计["抽卡没三星"].总计, 0);
      if (star >= 3) {
        var pityTriggered = no3 + 1 >= pityMax;
        bumpCounter("抽卡没三星", -no3);
        if (hid === up) {
          var nextUp = num(S.gdata.统计["下轮保底up"] && S.gdata.统计["下轮保底up"].总计, 0);
          if (nextUp) bumpCounter("下轮保底up", -nextUp);
        } else if (pityTriggered && poolName === "概率up池") {
          bumpCounter("下轮保底up", 1);
        }
      } else bumpCounter("抽卡没三星", 1);
      if (mode === "up") {
        bumpCounter("招募令获得" + upTag, 1);
        bumpCounter("概率up获得总次数", 1);
      }
    }
    if (currency === "diamond" && n === 10) bumpCounter("虹石10连抽卡", 1);
    if (currency === "coin" && n === 10) bumpCounter("金币10连抽卡", 1);
    var costType = cost.currency === "7" ? "消耗品" : "货币";
    var costItem = bagItem(cost.currency, costType);
    if (!costItem) {
      addBag(cost.currency, 0, costType, cost.currency === "7" ? "单抽券" : undefined);
      costItem = bagItem(cost.currency, costType);
    }
    if (costItem && cost.count > 0) {
      costItem.数量 = Math.max(0, num(costItem.数量) - cost.count);
      deducted.push({ 类型: costItem.类型, id: String(cost.currency), 数量: cost.count });
    }
    return { 奖励: rewards, 扣减: deducted };
  }

  // ===== 全量业务真源辅助（23 server / 190 action，基于原服探测与 sysdata 68 表） =====
  function rows(name) { return (SYSDATA && SYSDATA[name]) || []; }
  function row(name, id, key) {
    key = key || "id";
    var arr = rows(name);
    for (var i = 0; i < arr.length; i++)
      if (String(arr[i][key]) === String(id)) return arr[i];
    return null;
  }
  function parseReward(str) {
    var out = [];
    if (!str) return out;
    var parts = String(str).split(/[;|]/);
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i].split(",");
      if (p.length >= 3) out.push({
        类型: p[0], id: p[1], 数量: num(p[2]),
        名称: (p[0] === "经验" || p[0] === "账号经验") ? "经验" : itemNameOf(p[1], p[0])
      });
    }
    return out;
  }
  function addRewardList(list) {
    for (var i = 0; i < list.length; i++) {
      var r = list[i], kind = r.类型, id = r.id, cnt = num(r.数量);
      if (kind === "经验" || kind === "账号经验") addExp(cnt);
      else if (kind === "货币" || kind === "金币")
        addBag(id === undefined || id === null ? 3 : id, cnt, "货币", String(id) === "4" ? "虹石" : "金币");
      else if (id !== undefined && id !== null) addBag(id, cnt, kind);
    }
  }
  function addRewardString(str) {
    var list = parseReward(str);
    addRewardList(list);
    return list;
  }
  // 奇遇真源 data_事件_奇遇 的奖励支持 "#" 分隔概率组：
  // "消耗品,6,1,0.1#消耗品,5,1,0.8#消耗品,4,1,0.1"
  function rollProbabilityReward(str) {
    var groups = String(str || "").split("#");
    var weighted = 0;
    for (var i = 0; i < groups.length; i++) {
      var p = groups[i].split(",");
      if (p.length < 3) continue;
      if (p.length >= 4 && parseFloat(p[3]) > 0) weighted += parseFloat(p[3]);
    }
    var picked = null;
    if (weighted > 0) {
      var roll = Math.random();
      var acc = 0;
      for (var j = 0; j < groups.length; j++) {
        var q = groups[j].split(",");
        if (q.length < 3 || parseFloat(q[3]) <= 0) continue;
        acc += parseFloat(q[3]) / weighted;
        if (roll <= acc) { picked = q; break; }
      }
    } else {
      picked = groups[0].split(",");
    }
    if (!picked || picked.length < 3) return [];
    var kind = picked[0], id = picked[1], cnt = num(picked[2]);
    return [{ 类型: kind, id: id, 名称: itemNameOf(id, kind), 数量: cnt }];
  }
  // 原服英雄实例真源：gdata.英雄 元素同时含实例 id 与配置表 英雄id，
  // 以及成长值/资质评价/部位装备/技能等级等字段。客户端 CHero.getHeroBasedata
  // 读 英雄id，UISuccubaDetail.onBind 直接读 名称/主动技能/生命成长 等。
  // 原服探测样本（.local/probe/*.json）中 1 号露丝：15.5/26.4/18.9/20，总评价 B~A。
  function growthOf(def, key, bias) {
    var base = parseFloat(def[key]) || 1;
    var star = num(def.星级, 1);
    var v = 15 + base * 3.1 + star * 0.9 + bias;
    return Math.round(Math.max(8, Math.min(31, v)) * 10) / 10;
  }
  function gradeOf(v) {
    return v >= 29 ? "S" : v >= 22 ? "A" : v >= 15 ? "B" : "C";
  }
  function makeHero(id) {
    var hid = String(id);
    var def = row("data_角色", hid) || rows("data_角色")[0] || { id: hid, 名称: "魔法使" + hid, 星级: "1", 定位: "攻击型" };
    hid = String(def.id);
    var hpG = hid === "1" ? 15.5 : growthOf(def, "生命", 0.4);
    var atkG = hid === "1" ? 26.4 : growthOf(def, "攻击", 2.6);
    var defG = hid === "1" ? 18.9 : growthOf(def, "防御", 1.1);
    var dexG = hid === "1" ? 20.0 : growthOf(def, "敏捷", 3.2);
    var avg = (hpG + atkG + defG + dexG) / 4;
    var acc = (typeof S !== "undefined" && S && S.gdata && S.gdata.资料 && S.gdata.资料.id)
      || (INITIAL && INITIAL.gdata && INITIAL.gdata.资料 && INITIAL.gdata.资料.id) || "offline";
    var prefix = String(acc);
    _uidSeq++;
    // 全局递增序号保证重复角色/不同星级实例 id 永不碰撞；不消耗随机数，保证概率抽样可复现
    var uid = prefix + "_" + hid + "_" + _uidSeq;
    return {
      id: uid,
      英雄id: hid,
      名称: def.名称,
      定位: def.定位,
      星级: num(def.星级, 1),
      等级: 1,
      经验: 0,
      生命: 0,
      生命成长: hpG,
      攻击成长: atkG,
      防御成长: defG,
      敏捷成长: dexG,
      好感成长: 0,
      合体值: 0,
      好感: 0,
      好感上限: "25",
      好感下限: "0",
      信赖度级别: "陌生",
      信赖度: 0,
      总评价: gradeOf(avg),
      等阶: 1,
      主动技能等级: 1,
      被动技能等级: 1,
      技能等级: {},
      今日送礼: [],
      锁定: false,
      装备: { 部位一: [], 部位二: [], 部位三: [], 部位四: [], 部位五: [], 部位六: [] }
    };
  }
  function normalizeHero(h) {
    if (!h || typeof h !== "object") return null;
    // 兼容旧存档：旧版用配置表 id 作为实例 id，且缺 英雄id 字段
    var hid = String(h.英雄id || h.id);
    if (!row("data_角色", hid)) hid = String(h.id);
    var def = row("data_角色", hid);
    var fresh = makeHero(hid);
    if (def) {
      var keep = ["id", "等级", "经验", "生命", "合体值", "好感", "信赖度", "锁定", "今日送礼", "装备", "主动技能等级", "被动技能等级", "技能等级", "等阶"];
      for (var i = 0; i < keep.length; i++) {
        var key = keep[i];
        if (h[key] !== undefined && !(key === "星级" && !def)) fresh[key] = h[key];
      }
      if (h.生命成长 !== undefined && h.生命成长 !== null && String(h.生命成长).trim() !== "") fresh.生命成长 = parseFloat(h.生命成长);
      if (h.攻击成长 !== undefined && h.攻击成长 !== null && String(h.攻击成长).trim() !== "") fresh.攻击成长 = parseFloat(h.攻击成长);
      if (h.防御成长 !== undefined && h.防御成长 !== null && String(h.防御成长).trim() !== "") fresh.防御成长 = parseFloat(h.防御成长);
      if (h.敏捷成长 !== undefined && h.敏捷成长 !== null && String(h.敏捷成长).trim() !== "") fresh.敏捷成长 = parseFloat(h.敏捷成长);
      // 英雄实例星级不得低于配置表原生星级，否则 CHero.getUpStarData 会返回 undefined
      fresh.星级 = Math.max(num(def.星级, 1), num(h.星级, 1));
      if (h.总评价 !== undefined) fresh.总评价 = h.总评价;
      if (h.信赖度级别 !== undefined) fresh.信赖度级别 = h.信赖度级别;
      if (h.定位 !== undefined) fresh.定位 = h.定位;
      if (h.名称 !== undefined) fresh.名称 = h.名称;
      if (h.英雄id !== undefined) fresh.英雄id = String(h.英雄id);
      else fresh.英雄id = String(def.id);
      if (h.id && (!/^[0-9]+$/.test(String(h.id)) || h.英雄id === undefined)) fresh.id = String(h.id);
      fresh.总评价 = gradeOf((fresh.生命成长 + fresh.攻击成长 + fresh.防御成长 + fresh.敏捷成长) / 4);
      fresh.装备 = fresh.装备 || {};
      for (var p = 1; p <= 6; p++) {
        var pk = "部位" + ["一", "二", "三", "四", "五", "六"][p - 1];
        if (!fresh.装备[pk]) fresh.装备[pk] = [];
      }
    }
    return fresh;
  }
  function normalizeHeroes(g) {
    if (!g || !g.英雄) return;
    var out = [];
    for (var i = 0; i < g.英雄.length; i++) {
      var raw = g.英雄[i];
      var hid = String((raw && raw.英雄id) || (raw && raw.id) || "");
      var def = row("data_角色", hid);
      // 1001 卫兵等纯战斗单位无技能/立绘，不应出现在玩家英雄列表
      if (!def || !def.主动技能 || !def.被动技能) continue;
      var h = normalizeHero(raw);
      if (h) {
        out.push(h);
        if (g.已拥有英雄 && g.已拥有英雄.indexOf(String(h.英雄id)) < 0) g.已拥有英雄.push(String(h.英雄id));
      }
    }
    g.英雄 = out;
  }
  // 按实例 id 精确定位（重复角色不能按 英雄id 模糊匹配）
  function heroById(hid) {
    hid = String(hid);
    if (!hid) return null;
    for (var i = 0; i < S.gdata.英雄.length; i++)
      if (String(S.gdata.英雄[i].id) === hid) return S.gdata.英雄[i];
    return null;
  }
  // 建筑挂机只读实例，不凭空造英雄
  function ensureHero(id) { return heroById(id); }
  function heroOf(data) {
    return heroById(data.hero_id || data.name || data.src_hero_id);
  }
  function clearHeroFromQueues(hid) {
    var g = S.gdata;
    // 出战队伍（客户端 isHeroFighting 遍历 1~4 队）
    for (var t = 1; t <= 6; t++) {
      var team = g.队伍 && g.队伍[t];
      if (!Array.isArray(team)) continue;
      for (var k = 0; k < team.length; k++) if (String(team[k]) === hid) team[k] = 0;
    }
    // 挂机/巡逻/温泉/迷宫队伍：旧版未清理这些引用，合体或派遣后队列残留失效 id 造成数据吞并
    var queues = [X.idle, X.patrol, g.巡逻, g.放置];
    for (var q = 0; q < queues.length; q++) {
      var bag = queues[q];
      if (!bag) continue;
      for (var area in bag) {
        var rec = bag[area];
        if (!rec || typeof rec !== "object") continue;
        if (Array.isArray(rec.队伍))
          for (var j = 0; j < rec.队伍.length; j++) if (String(rec.队伍[j]) === hid) rec.队伍[j] = 0;
      }
    }
    if (X.hotspring && Array.isArray(X.hotspring.英雄))
      for (var s = 0; s < X.hotspring.英雄.length; s++)
        if (String(X.hotspring.英雄[s]) === hid) X.hotspring.英雄[s] = 0;
    if (g.迷宫 && g.迷宫.爬塔 && g.迷宫.爬塔.队伍 && Array.isArray(g.迷宫.爬塔.队伍.英雄列表)) {
      var ml = g.迷宫.爬塔.队伍.英雄列表;
      for (var m = 0; m < ml.length; m++) if (ml[m] && String(ml[m].id) === hid) ml[m].pos = 0;
    }
  }
  function removeHero(h) {
    if (!h) return;
    var hid = String(h.id);
    for (var i = 0; i < S.gdata.英雄.length; i++)
      if (String(S.gdata.英雄[i].id) === hid) { S.gdata.英雄.splice(i, 1); break; }
    clearHeroFromQueues(hid);
    if (String(S.gdata.资料 && S.gdata.资料.看板娘) === hid)
      S.gdata.资料.看板娘 = S.gdata.英雄.length ? String(S.gdata.英雄[0].id) : "";
  }
  // 原服升星/合体数值真源：data_角色_升星消耗 按 (原生星级, 升星状态) 索引，
  // 客户端 CHero.getUpStarData(原生星级, 当前星级) 与 UISuccubaSelect.fillChange 均按此取合体值。
  function upStarRow(origStar, curStar) {
    var arr = rows("data_角色_升星消耗");
    for (var i = 0; i < arr.length; i++)
      if (num(arr[i].原生星级) === num(origStar) && num(arr[i].升星状态) === num(curStar)) return arr[i];
    return null;
  }
  function mixValueOf(h) {
    var def = row("data_角色", h.英雄id || h.id);
    var rowData = upStarRow(num(def && def.星级, 1), num(h.星级, 1));
    return rowData ? num(rowData.合体值) : 0;
  }
  function dispatchRewardOf(h) {
    var def = row("data_角色", h.英雄id || h.id);
    if (!def) return [];
    var list = parseReward(num(h.星级, 1) >= 5 ? (def.派遣满星收益 || "") : (def.派遣收益 || ""));
    for (var i = 0; i < list.length; i++)
      list[i].名称 = itemNameOf(list[i].id, list[i].类型);
    return list;
  }
  function templateOf(server, action) { return SAMPLES[server + "." + action] || null; }
  function applyExtra(resp, server, action) {
    var t = templateOf(server, action);
    if (t && t.extra) for (var k in t.extra) if (resp[k] === undefined) resp[k] = clone(t.extra[k]);
    return resp;
  }
  function applySample(resp, server, action) {
    var t = templateOf(server, action);
    if (!t) return resp;
    if (t.code !== undefined && t.code !== 0) {
      resp.code = t.code;
      if (t.msg) resp.msg = t.msg;
      return resp;
    }
    return applyExtra(resp, server, action);
  }
  function payCost(resp, kind, id, count) {
    var it = bagItem(id);
    if (!it || num(it.数量) < count) { resp.code = -1; resp.msg = "不足"; return false; }
    it.数量 = num(it.数量) - count;
    resp.扣减.push({ 类型: kind, id: String(id), 数量: count });
    return true;
  }
  function listField(name, def) {
    if (X[name] === undefined) X[name] = def ? clone(def) : [];
    return X[name];
  }
  function dictField(name, def) {
    if (X[name] === undefined) X[name] = def ? clone(def) : {};
    return X[name];
  }

  // 全量 action 处理器表：key = "Server.action"
  var H = {};

  // --- Activity ---
  // 月卡每天奖励真源 data_字典「月卡每天奖励」= "货币,4,60;货币,5,50"（60 虹石 + 50 能量）
  function monthCardDailyReward(r) {
    if (num(S.gdata.资料.月卡剩余天数) <= 0) { r.code = -1; r.msg = "请先购买月卡"; return; }
    if (X["月卡奖励日期"] === todayStr()) { r.code = -1; r.msg = "今日已领取月卡奖励"; return; }
    X["月卡奖励日期"] = todayStr();
    S.gdata.资料.月卡剩余天数 = Math.max(0, num(S.gdata.资料.月卡剩余天数) - 1);
    bumpCounter("月卡奖励");
    r.奖励 = addRewardString(dictValue("月卡每天奖励", "货币,4,60;货币,5,50"));
  }
  H["Activity.RewardMouthCard"] = function (d, r) { monthCardDailyReward(r); };
  H["Activity.getTodayStar"] = function (d, r) { r.code = -1; r.msg = "活动未开启"; };
  H["Activity.rewardTodayStar"] = function (d, r) { r.code = -1; r.msg = "活动未开启"; };

  // --- Bag ---
  H["Bag.expand"] = function (d, r) {
    var cat = String(d.type || "道具") + "扩容";
    X["扩容次数"] = X["扩容次数"] || {};
    var seq = num(X["扩容次数"][cat]) + 1;
    var t = null, arr = rows("data_道具与装备_扩充消耗");
    for (var i = 0; i < arr.length; i++)
      if (arr[i]["类别"] === cat && num(arr[i]["次数"]) === seq) { t = arr[i]; break; }
    if (!t) { r.code = -1; r.msg = "扩容配置缺失"; return; }
    if (!payCost(r, "货币", 3, num(t.金币消耗))) return;
    X["扩容次数"][cat] = seq;
    X["背包容量"] = num(X["背包容量"], 200) + num(t.增加上限, 5);
  };

  // --- Building ---
  H["Building.Idle"] = function (d, r) {
    var h = ensureHero(d.hero1 || d.hero2 || d.hero3 || 1);
    var coin = 100;
    addBag(3, coin, "货币", "金币");
    r.奖励 = [{ 类型: "货币", id: "3", 数量: coin }];
  };
  H["Building.update"] = function (d, r) { r.建筑 = clone(S.gdata.建筑); };

  // --- Chat ---
  H["Chat.GetList"] = function (d, r) { r.chat_list = listField("chat_" + (d.friend_id || "0"), []); };
  H["Chat.GetListGuild"] = function (d, r) { r.chat_list = listField("guild_chat", []); };
  H["Chat.Send"] = function (d, r) {
    var fid = String(d.friend_id);
    var ok = false;
    for (var i = 0; i < S.friend_list.length; i++) if (String(S.friend_list[i].id) === fid) { ok = true; break; }
    if (!ok) { r.code = -1; r.msg = "双方不是好友，不能发消息"; return; }
    var arr = listField("chat_" + fid, []);
    arr.push({ 内容: String(d.content || ""), 时间: now(), 发送者: S.gdata.资料.id });
  };
  H["Chat.SendGuild"] = function (d, r) {
    if (!X.guild) { r.code = -1; r.msg = "找不到玩家公会信息"; return; }
    listField("guild_chat", []).push({ 内容: String(d.content || ""), 时间: now(), 发送者: S.gdata.资料.id });
  };

  // --- Equip ---
  H["Equip.Intensify"] = H["Equip.intensify"] = function (d, r) {
    var h = heroOf(d);
    if (!h) { r.code = -1; r.msg = "非法英雄数据"; return; }
    var stone = bagItem("14");
    if (!stone || num(stone.数量) <= 0) { r.code = -1; r.msg = "强化石必须大于0"; return; }
    if (d.action === "Intensify" && num(h.强化等级) >= 60) { r.code = -1; r.msg = "当前装备已达到强化上限"; return; }
    if (!payCost(r, "消耗品", 14, num(d.count, 1))) return;
    h.装备 = h.装备 || {};
    h.强化等级 = num(h.强化等级) + num(d.count, 1);
    h.装备[d.pos || 1] = num(h.装备[d.pos || 1]) + num(d.count, 1);
  };
  H["Equip.oneKeyIntensify"] = function (d, r) {
    var h = heroOf(d);
    if (!h) { r.code = 40005; r.msg = "非法英雄数据"; return; }
    var stone = bagItem("14");
    if (!stone || num(stone.数量) <= 0) { r.code = -1; r.msg = "强化石必须大于0"; return; }
    h.强化 = num(h.强化) + 1;
  };
  H["Equip.upgradeRand"] = function (d, r) {
    var h = heroOf(d);
    if (!h) { r.code = 40005; r.msg = "非法英雄数据"; return; }
    var stone = bagItem("14");
    if (!stone || num(stone.数量) < num(d.count, 1)) { r.code = 40004; r.msg = "道具数量不足"; return; }
    if (!payCost(r, "消耗品", 14, num(d.count, 1))) return;
    h.装备 = h.装备 || {};
    h.装备[d.pos || 1] = num(h.装备[d.pos || 1]) + 1;
  };
  H["Equip.upgradeRandByItem"] = function (d, r) {
    var h = heroOf(d);
    if (!h) { r.code = 40005; r.msg = "非法英雄数据"; return; }
    if (!bagItem(d.item_id)) { r.code = 40004; r.msg = "道具数量不足"; return; }
    h.装备 = h.装备 || {};
    h.装备[d.pos || 1] = num(h.装备[d.pos || 1]) + 1;
  };

  // --- Friend ---
  H["Friend.getApplyList"] = function (d, r) { r.friend_apply_list = listField("friend_apply", []); };
  H["Friend.getFriendList"] = function (d, r) { r.friend_list = clone(S.friend_list); };
  H["Friend.getLatelyList"] = function (d, r) { r.friend_lately_list = listField("friend_lately", []); };
  H["Friend.search"] = function (d, r) {
    var fid = String(d.friend_id || "");
    var fr = null;
    for (var i = 0; i < S.friend_list.length; i++)
      if (String(S.friend_list[i].id) === fid) { fr = S.friend_list[i]; break; }
    r.玩家资料 = fr ? clone(fr) : { id: fid, 名字: fid ? ("魔法使" + fid.slice(-4)) : "" };
  };
  H["Friend.requestApply"] = function (d, r) { listField("friend_apply", []).push({ id: String(d.friend_id), 名字: "魔法使" }); };
  H["Friend.agreeApply"] = H["Friend.agreeAllApply"] = function (d, r) {
    var ap = listField("friend_apply", []), kept = [];
    for (var i = 0; i < ap.length; i++) {
      if (d.action === "agreeAllApply" || String(ap[i].id) === String(d.friend_id)) S.friend_list.push(ap[i]);
      else kept.push(ap[i]);
    }
    X.friend_apply = kept;
  };
  H["Friend.rejectApply"] = function (d, r) {
    var ap = listField("friend_apply", []), kept = [];
    for (var i = 0; i < ap.length; i++) if (String(ap[i].id) !== String(d.friend_id)) kept.push(ap[i]);
    X.friend_apply = kept;
  };
  H["Friend.delete"] = function (d, r) {
    var fl = [], found = false;
    for (var i = 0; i < S.friend_list.length; i++)
      if (String(S.friend_list[i].id) === String(d.friend_id)) found = true;
      else fl.push(S.friend_list[i]);
    S.friend_list = fl;
    r.reason = found ? "已删除好友" : "没有此玩家申请信息";
  };
  H["Friend.sendPhy"] = function (d, r) { r.支援信息 = dictField("friend_support", {}); };

  // --- Game（新增未特判项）---
  H["Game.getUpHero"] = function (d, r) { r.data = { 英雄: clone(S.gdata.英雄) }; };
  H["Game.getRedPoint"] = function (d, r) { r.red_point = dictField("red_point", {}); };
  H["Game.giftReward"] = function (d, r) {
    if (String(d.code || "") !== "offline") { r.code = -1; r.msg = "礼包兑换失败"; return; }
    var rew = [{ 类型: "货币", id: "3", 数量: 1000 }];
    addRewardList(rew); r.奖励 = rew;
  };
  // 奇遇真源：data_事件_奇遇 10 项，4 项随机事件按触发界面/发生率生成，6 项条件事件发生率 0。
  // 客户端每 60s 调用 Game.onlineEvent(当前界面名)，主界面 checkMeeting() 读 gdata.奇遇.事件.id 弹窗，
  // 点击领取发 Game.rewardOnlineEvent(id)。原服样本 checkOnlineEvent 的 tips 是关闭弹窗信号。
  function meetingTodayCount() {
    if (X["奇遇日期"] !== todayStr()) { X["奇遇日期"] = todayStr(); X["奇遇次数"] = {}; }
    return X["奇遇次数"];
  }
  H["Game.checkOnlineEvent"] = function (d, r) {
    r.tips = ["好像错过了什么有意思的事情……"];
  };
  H["Game.onlineEvent"] = function (d, r) {
    var g = S.gdata;
    if (!g.奇遇) g.奇遇 = { 冷却时间: 0, 事件: [] };
    if (g.奇遇.事件 && g.奇遇.事件.id) return; // 已有未领取事件，不覆盖
    var scene = String(d.name || "");
    var cnt = meetingTodayCount();
    var evs = rows("data_事件_奇遇");
    var pool = [];
    for (var i = 0; i < evs.length; i++) {
      var ev = evs[i];
      var p = parseFloat(ev["发生率"]);
      if (!(p > 0)) continue;
      var limit = num(ev["单天限制次数"], 1);
      if (limit > 0 && num(cnt[ev.id]) >= limit) continue;
      var scenes = String(ev["触发界面"] || "").split(/[、,，]/);
      for (var s = 0; s < scenes.length; s++)
        if (String(scenes[s]).trim() === scene) { pool.push(ev); break; }
    }
    for (var j = 0; j < pool.length; j++) {
      if (Math.random() < parseFloat(pool[j]["发生率"])) {
        g.奇遇.事件 = clone(pool[j]);
        g.奇遇.冷却时间 = now();
        r.事件 = clone(pool[j]);
        break;
      }
    }
  };
  H["Game.rewardOnlineEvent"] = function (d, r) {
    var ev = row("data_事件_奇遇", d.id);
    if (!ev) { r.code = -1; r.msg = "找不到指定奇遇事件"; return; }
    if (ev["消耗"]) {
      var costs = parseReward(ev["消耗"]);
      for (var i = 0; i < costs.length; i++)
        if (!payCost(r, costs[i].类型, costs[i].id, costs[i].数量)) return;
    }
    var rew = ev["奖励"] ? rollProbabilityReward(ev["奖励"]) : [];
    addRewardList(rew);
    r.奖励 = rew;
    var cnt = meetingTodayCount();
    cnt[ev.id] = num(cnt[ev.id]) + 1;
    if (S.gdata.奇遇) S.gdata.奇遇.事件 = [];
  };
  // 原服样本 Game.clickPanelGirl 为 code=0 且无奖励字段
  H["Game.clickPanelGirl"] = function (d, r) {};
  H["Game.expandHeroSpace"] = function (d, r) {
    var cost = row("data_角色_列表扩充消耗", num(S.gdata.资料.角色上限, 50) - 45);
    if (cost && cost.虹石消耗 && !payCost(r, "货币", 4, num(cost.虹石消耗))) return;
    S.gdata.资料.角色上限 = num(S.gdata.资料.角色上限, 50) + num(cost && cost.增加上限, 5);
  };

  // --- Gate ---
  H["Gate.enter"] = function (d, r) {
    X.gate = { gate_id: d.gate_id, gate_type: d.gate_type, 开始时间: now() };
    r.gate_info = clone(X.gate);
  };
  H["Gate.lose"] = function (d, r) {
    if (X.gate) X.gate = null;
  };
  H["Gate.cleanout"] = function (d, r) { X.gate = null; };

  // --- Guild（离线单机：可创建公会并管理，未建会时返回原服真实条件码）---
  function requireGuild(r, msg) {
    if (!X.guild) { r.code = -1; r.msg = msg || "会员状态异常"; return false; }
    return true;
  }
  H["Guild.getInfo"] = function (d, r) {
    if (!X.guild) { r.code = -1; r.msg = "没有此公会"; return; }
    r.guild_info = clone(X.guild);
  };
  H["Guild.create"] = function (d, r) {
    if (X.guild) { r.code = -1; r.msg = "数据异常，请联系管理员"; return; }
    var cfg = rows("data_公会")[0] || {};
    if (!payCost(r, "货币", 3, num(cfg.创建消耗金币, 10000))) return;
    X.guild = { id: 1, 名称: String(d.name || "离线公会"), 宣言: "", 成员: [{ id: S.gdata.资料.id, 名字: S.gdata.资料.名字 }] };
    S.gdata.资料.公会id = 1;
    S.gdata.资料.公会名称 = X.guild.名称;
    r.guild_info = clone(X.guild);
  };
  H["Guild.list"] = function (d, r) { r.guild_list = X.guild ? [clone(X.guild)] : []; };
  H["Guild.search"] = function (d, r) { r.guild_list = X.guild && String(d.name || "") === X.guild.名称 ? [clone(X.guild)] : []; };
  H["Guild.getApplyList"] = function (d, r) { if (!requireGuild(r, "会员状态异常")) return; r.guild_apply_list = listField("guild_apply", []); };
  H["Guild.listLog"] = function (d, r) { if (!requireGuild(r, "找不到指定的公会成员")) return; r.guild_log = listField("guild_log", []); };
  H["Guild.getHistory"] = function (d, r) { if (!requireGuild(r, "不足")) return; r.guild_history = listField("guild_history", []); };
  H["Guild.apply"] = function (d, r) { r.code = -1; r.msg = "找不到指定的公会"; };
  H["Guild.quit"] = function (d, r) {
    if (!requireGuild(r, "数据异常，请联系管理员")) return;
    X.guild = null; S.gdata.资料.公会id = 0; S.gdata.资料.公会名称 = "";
  };
  H["Guild.setDeclaration"] = function (d, r) { if (!requireGuild(r, "非法会员")) return; X.guild.宣言 = String(d.declaration || ""); };
  H["Guild.rename"] = function (d, r) {
    if (!requireGuild(r, "非法会员")) return;
    X.guild.名称 = String(d.name || "离线公会"); S.gdata.资料.公会名称 = X.guild.名称;
  };
  H["Guild.setSetup"] = function (d, r) { if (!requireGuild(r, "非法会员")) return; X.guild.设置 = { 等级限制: d.limit_level, 验证: d.validate }; };
  H["Guild.agree"] = H["Guild.reject"] = function (d, r) {
    if (!requireGuild(r, "没有此玩家申请信息")) return;
  };
  H["Guild.getOut"] = H["Guild.setViceChairman"] = H["Guild.cancelViceChairman"] = function (d, r) {
    if (!requireGuild(r, "会员状态异常")) return;
  };

  // --- Hero（21 项）---
  function heroLevelRow(lv) {
    var tbl = rows("data_角色_等级消耗");
    for (var i = 0; i < tbl.length; i++)
      if (num(tbl[i].角色等级, i + 1) === num(lv)) return tbl[i];
    return null;
  }
  function heroMaxLevel() {
    var acc = accountLevelRow(num(S.gdata.资料.等级, 1));
    var cap = acc ? num(acc.角色等级上限, 60) : 60;
    return Math.max(1, Math.min(60, cap || 60));
  }
  // 英雄经验真源：data_角色_等级消耗（按「角色等级」索引「升级所需经验」），
  // 客户端 UISuccubaDetail 读 CHero.getNextLevelExp(等级+1) 画经验条、读 a.升级 播升级动画。
  function addHeroExp(h, amount, r) {
    var cap = heroMaxLevel(), leveled = false;
    h.经验 = num(h.经验) + num(amount);
    var lv = num(h.等级, 1), rowData = heroLevelRow(lv);
    while (lv < cap && rowData && num(h.经验) >= num(rowData.升级所需经验, 100)) {
      h.经验 -= num(rowData.升级所需经验, 100);
      lv++;
      rowData = heroLevelRow(lv);
      leveled = true;
    }
    if (lv >= cap) h.经验 = 0;
    h.等级 = lv;
    h.升级 = leveled ? 1 : 0;
    if (leveled) r.角色升级 = true;
    return leveled;
  }
  function consumeBagTyped(r, kind, id, count) {
    var it = bagItem(id, kind);
    if (!it || num(it.数量) < count) { r.code = 40004; r.msg = "道具数量不足"; return false; }
    it.数量 = num(it.数量) - count;
    r.扣减.push({ 类型: kind, id: String(id), 数量: count });
    return true;
  }
  // 客户端 UISuccubaSelect.getShowList 的 isUpStar 合体素材规则：
  // 同名角色、未锁定、非自身、素材星级 <= 主英雄星级、且未上阵/未外出/未温泉。
  function isHeroBusy(id) {
    var g = S.gdata;
    var hid = String(id);
    for (var no = 1; no <= 4; no++) {
      var team = g.队伍 && g.队伍[no];
      if (Array.isArray(team) && team.some(function (x) { return String(x) === hid; })) return true;
    }
    var areas = [X.idle, X.patrol, g.巡逻, g.放置];
    for (var a = 0; a < areas.length; a++) {
      var bag = areas[a];
      if (!bag) continue;
      for (var area in bag) {
        var rec = bag[area];
        if (rec && Array.isArray(rec.队伍) && num(rec.开始时间, 0) > 0
          && rec.队伍.some(function (x) { return String(x) === hid; })) return true;
      }
    }
    if (X.hotspring && num(X.hotspring.开始时间, 0) > 0 && Array.isArray(X.hotspring.英雄)
      && X.hotspring.英雄.some(function (x) { return String(x) === hid; })) return true;
    if (g.迷宫 && g.迷宫.爬塔 && g.迷宫.爬塔.队伍 && Array.isArray(g.迷宫.爬塔.队伍.英雄列表)
      && g.迷宫.爬塔.队伍.英雄列表.some(function (x) { return x && x.pos > 0 && String(x.id) === hid; })) return true;
    return false;
  }
  function canMixMaterial(main, mat) {
    if (!mat || String(mat.id) === String(main.id) || num(mat.锁定) === 1) return false;
    if (String(mat.名称) !== String(main.名称)) return false;
    if (num(mat.星级, 1) > num(main.星级, 1)) return false;
    return !isHeroBusy(mat.id);
  }
  H["Hero.upgradeStar"] = function (d, r) {
    var h = heroOf(d);
    if (!h) { r.code = 40005; r.msg = "非法英雄数据"; return; }
    var def = row("data_角色", h.英雄id || h.id);
    var cost = upStarRow(num(def && def.星级, 1), num(h.星级, 1));
    if (!cost) { r.code = 40005; r.msg = "非法英雄数据"; return; }
    if (num(h.合体值) < num(cost.升星所需合体值)) { r.code = -1; r.msg = "合体值不足"; return; }
    var spend = parseReward(String(cost.消耗 || ""))[0];
    if (spend && !payCost(r, "货币", spend.id, num(spend.数量))) return;
    var next = upStarRow(num(def && def.星级, 1), num(h.星级, 1) + 1);
    h.星级 = num(h.星级) + 1;
    h.合体值 = next ? num(next.合体值) : num(h.合体值);
    r.角色升级 = true;
  };
  H["Hero.upgradeRank"] = function (d, r) {
    var h = heroOf(d);
    if (!h) { r.code = 40005; r.msg = "非法英雄数据"; return; }
    if (num(h.品阶, 1) >= 3) { r.code = -1; r.msg = "已满阶"; return; }
    h.品阶 = num(h.品阶, 1) + 1;
  };
  H["Hero.oneKeyUpgradeRank"] = H["Hero.oneKeyRankUpgrade"] = function (d, r) {
    var h = heroOf(d);
    if (!h) { r.code = 40005; r.msg = "非法英雄数据"; return; }
    if (num(h.品阶, 1) >= 3) { r.code = -1; r.msg = "已满阶"; return; }
    h.品阶 = num(h.品阶, 1) + 1;
    r.角色升级 = true;
  };
  H["Hero.upgradeSkillLevel"] = function (d, r) {
    var h = heroOf(d);
    if (!h) { r.code = 40005; r.msg = "非法英雄数据"; return; }
    var def = row("data_角色", h.英雄id || h.id);
    var cur = num((h.技能等级 || {})[d.type || 1], 0);
    var cost = null, tbl = rows("data_角色_技能消耗");
    for (var i = 0; i < tbl.length; i++)
      if (String(tbl[i].角色星级) === String(def && def.星级) && num(tbl[i].技能等级) === cur + 1) { cost = tbl[i]; break; }
    if (cost) {
      var item = parseReward(String(cost.消耗道具 || ""))[0];
      if (item && !consumeBagTyped(r, item.类型, item.id, num(item.数量))) return;
      if (num(cost.消耗金币, 0) > 0 && !payCost(r, "货币", 3, num(cost.消耗金币))) return;
    }
    h.技能等级 = h.技能等级 || {};
    h.技能等级[d.type || 1] = cur + 1;
  };
  H["Hero.oneKeyUpgradeStar"] = function (d, r) { H["Hero.upgradeStar"](d, r); };
  H["Hero.oneKeyUpLevel"] = function (d, r) {
    var h = heroOf(d);
    if (!h) { r.code = 40005; r.msg = "非法英雄数据"; return; }
    if (num(h.等级, 1) >= heroMaxLevel()) { r.code = -1; r.msg = "魔法使等级不能大于院长等级"; return; }
    var exp = 0;
    for (var i = 1; i <= 3; i++) {
      var it = bagItem(String(i), "消耗品");
      var def = row("data_物品_道具", i);
      if (it && def) {
        var cnt = num(it.数量);
        exp += cnt * num(def.具体值, 0);
        it.数量 = 0;
        r.扣减.push({ 类型: "消耗品", id: String(i), 数量: cnt });
      }
    }
    if (exp <= 0) { r.code = 40004; r.msg = "道具数量不足"; return; }
    addHeroExp(h, exp, r);
  };
  // 合体：消耗素材英雄实例累加主英雄合体值（重复角色的核心用途）
  // 客户端 UISuccubaSelect.refreshUpStarHero 发 mix(hero_id, hero_list)，
  // 素材合体值 = CHero.getUpStarData(素材配置表星级, 素材当前星级).合体值
  H["Hero.mix"] = function (d, r) {
    var h = heroOf(d);
    if (!h) { r.code = 40005; r.msg = "非法英雄数据"; return; }
    var list = Array.isArray(d.hero_list) ? d.hero_list : [];
    var gain = 0, used = [];
    for (var i = 0; i < list.length; i++) {
      var m = heroById(list[i]);
      if (!canMixMaterial(h, m)) continue;
      gain += mixValueOf(m);
      used.push(m);
    }
    if (!used.length) { r.code = 40005; r.msg = "非法英雄数据"; return; }
    for (i = 0; i < used.length; i++) removeHero(used[i]);
    h.合体值 = num(h.合体值) + gain;
    r.角色升级 = false;
  };
  H["Hero.oneKeyMix"] = function (d, r) {
    var h = heroOf(d);
    if (!h) { r.code = 40005; r.msg = "非法英雄数据"; return; }
    var def = row("data_角色", h.英雄id || h.id);
    var cost = upStarRow(num(def && def.星级, 1), num(h.星级, 1));
    var target = cost ? num(cost.升星所需合体值) : 0;
    // 只取客户端 isUpStar 允许的素材（同名/星级不高于主英雄/未锁定/未上阵），
    // 避免旧版一键合体把 4 星、5 星等不同星级角色一并吞掉。
    var cand = S.gdata.英雄.filter(function (x) { return canMixMaterial(h, x); })
      .sort(function (a, b) { return num(a.星级, 1) - num(b.星级, 1); });
    var gain = 0, used = [];
    for (var i = 0; i < cand.length && num(h.合体值) + gain < target; i++) {
      gain += mixValueOf(cand[i]);
      used.push(cand[i]);
    }
    if (!used.length) { r.code = -1; r.msg = "合体值已满"; return; }
    for (i = 0; i < used.length; i++) removeHero(used[i]);
    h.合体值 = num(h.合体值) + gain;
    r.角色升级 = false;
  };
  H["Hero.oneKeyWearEquip"] = H["Hero.wearEquip"] = function (d, r) {
    var h = heroOf(d);
    if (!h) { r.code = 40005; r.msg = "非法英雄数据"; return; }
    h.装备 = h.装备 || {};
    h.装备[d.pos || 1] = d.item_id;
  };
  H["Hero.useExpItem"] = function (d, r) {
    var h = heroOf(d);
    if (!h) { r.code = 40005; r.msg = "非法英雄数据"; return; }
    var cnt = Math.max(1, num(d.count, 1));
    if (!consumeBagTyped(r, "消耗品", d.item_id, cnt)) return;
    var def = row("data_物品_道具", d.item_id);
    addHeroExp(h, num(def && def.具体值, 60) * cnt, r);
  };
  H["Hero.giveGift"] = function (d, r) {
    var h = heroOf(d);
    if (!h) { r.code = -1; r.msg = "道具数量不足"; return; }
    h.信赖度 = num(h.信赖度) + 5;
  };
  H["Hero.unlock"] = function (d, r) {
    var h = heroOf(d);
    if (!h) { r.code = -1; r.msg = "非法英雄数据"; return; }
    h.锁定 = 0;
  };
  H["Hero.lock"] = function (d, r) { var h = heroOf(d); if (h) h.锁定 = 1; };
  // 派遣：移除英雄实例并按 data_角色.派遣收益 / 派遣满星收益 发放奖励
  function sellHeroOne(h, r) {
    var list = dispatchRewardOf(h);
    for (var i = 0; i < list.length; i++) r.奖励.push(list[i]);
    addRewardList(list);
    removeHero(h);
  }
  H["Hero.sell"] = function (d, r) {
    var h = heroOf(d);
    if (!h) { r.code = 40005; r.msg = "非法英雄数据"; return; }
    sellHeroOne(h, r);
  };
  H["Hero.sellBatch"] = function (d, r) {
    var list = Array.isArray(d.hero_list) ? d.hero_list : [];
    var done = 0;
    for (var i = 0; i < list.length; i++) {
      var h = heroById(list[i]);
      if (!h || num(h.锁定) === 1) continue;
      sellHeroOne(h, r);
      done++;
    }
    if (!done) { r.code = 40005; r.msg = "非法英雄数据"; }
  };
  H["Hero.interconvert"] = function (d, r) { r.code = 40005; r.msg = "非法英雄数据"; };
  H["Hero.updateFeeling"] = H["Hero.upgradeFeeling"] = H["Hero.setReliabilityTrue"] = function (d, r) {
    var h = heroOf(d);
    if (!h) { r.code = 40005; r.msg = "非法英雄数据"; return; }
    h.信赖度 = num(h.信赖度) + num(d.val, 1);
  };

  // --- Idle（派遣挂机 + 温泉招待，按原服条件码）---
  H["Idle.start"] = function (d, r) {
    var hs = [String(d.hero1 || ""), String(d.hero2 || ""), String(d.hero3 || "")].filter(function (x) { return x && x !== "0"; });
    var seen = {};
    for (var i = 0; i < hs.length; i++) {
      if (seen[hs[i]]) { r.code = -1; r.msg = "只能放置不同的角色"; return; }
      seen[hs[i]] = 1;
    }
    var area = String(d.area_name || "舍间");
    X.idle = X.idle || {};
    X.idle[area] = { 英雄: hs, 开始时间: now(), 地区: area };
  };
  H["Idle.update"] = H["Idle.callback"] = H["Idle.reward"] = function (d, r) {
    var area = String(d.area_name || "舍间");
    X.idle = X.idle || {};
    if (!X.idle[area]) {
      // 原服 update/callback 对未派遣区域返回 code=0（空结算），reward 才报「该区域尚未挂机」
      if (d.action === "reward") { r.code = -1; r.msg = "该区域尚未挂机"; }
      return;
    }
    var rew = [{ 类型: "货币", id: "3", 名称: "金币", 数量: 100 }];
    addRewardList(rew); r.奖励 = rew;
    X.idle[area].开始时间 = now();
  };
  H["Idle.hotSpringInvite"] = function (d, r) {
    var h = heroOf(d);
    if (!h) { r.code = 40005; r.msg = "非法英雄数据"; return; }
    X.hotspring = { 英雄: [String(h.id)], 开始时间: now() };
  };
  H["Idle.hotSpringAdvanced"] = H["Idle.hotSpringAdvancedBreach"] = function (d, r) {
    var h = heroOf(d);
    if (!h) { r.code = 40005; r.msg = "非法英雄数据"; return; }
    if (!X.hotspring) { r.code = -1; r.msg = "当前没有英雄在温泉招待中"; return; }
  };
  H["Idle.hotSpringReward"] = function (d, r) {
    if (!X.hotspring) { r.code = -1; r.msg = "当前没有英雄在温泉招待中"; return; }
    var rew = [{ 类型: "货币", id: "3", 名称: "金币", 数量: 200 }];
    addRewardList(rew); r.奖励 = rew;
  };

  // --- Item ---
  H["Item.useItem"] = function (d, r) {
    var it = bagItem(d.item_id);
    if (!it) { r.code = -1; r.msg = "物品不存在"; return; }
    it.数量 = num(it.数量) - num(d.count, 1);
    r.奖励 = [{ 类型: "经验", id: "1", 数量: 60 }];
    addExp(60);
  };
  H["Item.useHeroItem"] = function (d, r) {
    var it = bagItem(d.item_id);
    if (!it) { r.code = 40004; r.msg = "道具数量不足"; return; }
    var h = heroOf(d); if (h) h.经验 = num(h.经验) + 60;
  };
  H["Item.sell"] = function (d, r) {
    var it = bagItem(d.item_id);
    if (it && it["类型"] === "货币") { r.code = -1; r.msg = "道具不能出售"; return; }
    if (!it || num(it.数量) < num(d.count, 1)) { r.code = 40004; r.msg = "道具数量不足"; return; }
    var cnt = num(d.count, 1);
    it.数量 = num(it.数量) - cnt;
    addBag(3, cnt, "货币", "金币");
    r.奖励 = [{ 类型: "货币", id: "3", 数量: cnt }];
  };
  H["Item.mixEquip"] = H["Item.mixHeroBaby"] = function (d, r) {
    var it = bagItem(d.item_id);
    if (!it || num(it.数量) < num(d.count, 1)) { r.code = 40004; r.msg = "道具数量不足"; return; }
    it.数量 = num(it.数量) - num(d.count, 1);
  };

  // --- Kindergarten（8 项，直接操作客户端真源 gdata.魔女幼儿园.床位）---
  // 原服床位真源（.local/probe/Kindergarten__upgrade.json）：
  // {位置, 状态:-1未解锁/0空/1孵化中, 宝宝id, 开始时间, 结束时间, 魔女数据, 帐号经验, 锁定}
  function bedOf(pos) {
    var kg = S.gdata.魔女幼儿园 || (S.gdata.魔女幼儿园 = { 阶段: 0, 扩建次数: 0, 床位上限: 6, 床位: [] });
    kg.床位 = kg.床位 || [];
    for (var i = 0; i < kg.床位.length; i++)
      if (String(kg.床位[i].位置) === String(pos)) return kg.床位[i];
    return null;
  }
  H["Kindergarten.extend"] = function (d, r) {
    var kg = S.gdata.魔女幼儿园;
    kg.扩建次数 = num(kg.扩建次数) + 1;
    for (var i = 0; i < kg.床位.length; i++)
      if (num(kg.床位[i].状态) === -1) { kg.床位[i].状态 = 0; break; }
  };
  H["Kindergarten.unlock"] = function (d, r) {
    var b = bedOf(d.bed_pos || 1);
    if (b) b.状态 = 0;
  };
  H["Kindergarten.lock"] = function (d, r) {
    var b = bedOf(d.bed_pos || 1);
    if (b) b.锁定 = true;
  };
  H["Kindergarten.train"] = function (d, r) {
    var b = bedOf(d.bed_pos), hid = String(d.baobao_id || "");
    if (!b) { r.code = -1; r.msg = "床位不存在"; return; }
    if (num(b.状态) !== 0) { r.code = -1; r.msg = "该床位正在孵化中"; return; }
    var it = bagItem(hid, "宝宝");
    if (!it || num(it.数量) < 1) { r.code = 40004; r.msg = "道具数量不足"; return; }
    var def = row("data_物品_宝宝", hid);
    it.数量 = num(it.数量) - 1;
    b.状态 = 1;
    b.宝宝id = num(hid);
    b.开始时间 = now();
    b.结束时间 = now() + num(def && def["孵化角色所需时间"], 300);
    b.锁定 = false;
    b.魔女数据 = makeHero(hid);
    b.帐号经验 = String((def && def["孵化获得账号经验"]) || 1);
    r.扣减.push({ 类型: "宝宝", id: hid, 数量: 1 });
  };
  H["Kindergarten.useSpeedItem"] = function (d, r) {
    var c = num(d.count, 1), b = bedOf(d.bed_pos || 1);
    if (!b || num(b.状态) !== 1) { r.code = 40006; r.msg = "非法使用道具"; return; }
    if (!payCost(r, "消耗品", 16, c)) return;
    b.结束时间 = Math.max(now(), num(b.结束时间) - c * 1800);
  };
  // 孵化完成：把宝宝转为 gdata.英雄 实例，客户端 UIReward 读取 奖励[类型=="英雄"]
  H["Kindergarten.baobaoGrowup"] = function (d, r) {
    var list = d.bed_pos_list || [];
    for (var i = 0; i < list.length; i++) {
      var b = bedOf(list[i]);
      if (!b || num(b.状态) !== 1 || num(b.结束时间, 1) - now() > 0) continue;
      var hid = String(b.宝宝id || (b.魔女数据 && b.魔女数据.英雄id) || "");
      if (!hid) continue;
      // 原服每次孵化都生成独立英雄实例，同名角色可重复入库（合体/派遣素材）
      var h = addHeroInstance(S.gdata, hid);
      // UIIcon.showData 对「英雄」奖励调用 CHero.getHerodata(id)，必须返回英雄实例 id
      r.奖励.push({ 类型: "英雄", id: h.id, 名称: h.名称, 数量: 1 });
      // 客户端「幼儿园培育1名宝宝」悬赏按 统计["孵化角色"] 判定完成
      bumpCounter("孵化角色", 1);
      var exp = num(b.帐号经验, 1);
      if (exp > 0) { addExp(exp); r.奖励.push({ 类型: "经验", id: "1", 名称: "经验", 数量: exp }); }
      b.状态 = 0;
      delete b.宝宝id; delete b.魔女数据; delete b.结束时间; delete b.开始时间; delete b.帐号经验;
    }
  };
  H["Kindergarten.sell"] = function (d, r) {
    var list = d.bed_pos_list || [];
    for (var i = 0; i < list.length; i++) {
      var b = bedOf(list[i]);
      if (!b || num(b.状态) !== 1) continue;
      var hid = String(b.宝宝id || "");
      var def = row("data_物品_宝宝", hid);
      if (def) r.奖励.push({ 类型: "货币", id: "3", 名称: "金币", 数量: num(def.售出价格) * 10 });
      b.状态 = 0;
      delete b.宝宝id; delete b.魔女数据; delete b.结束时间; delete b.开始时间; delete b.帐号经验;
    }
  };

  // --- Mail（6 项）---
  H["Mail.list"] = function (d, r) { r.mail_list = listField("mail", []); };
  H["Mail.read"] = function (d, r) {
    var list = listField("mail", []);
    for (var i = 0; i < list.length; i++)
      if (String(list[i].id) === String(d.mail_id)) { list[i].已读 = 1; return; }
    r.code = -1; r.msg = "没有此邮件";
  };
  H["Mail.reward"] = function (d, r) {
    var ids = d.mail_ids || [], list = listField("mail", []), got = [], found = false, claimed = false;
    for (var i = 0; i < list.length; i++)
      if (ids.indexOf(String(list[i].id)) >= 0) {
        found = true;
        if (!list[i].已领取) {
          list[i].已领取 = 1; claimed = true;
          if (list[i].奖励) got.push(list[i].奖励);
          if (list[i].获得奖励) addRewardString(list[i].获得奖励);
        } else claimed = true;
      }
    if (!found) { r.code = -1; r.msg = "没有此邮件"; return; }
    if (!got.length) { r.code = -1; r.msg = "邮件奖励已领取"; return; }
    r.奖励 = got;
  };
  H["Mail.delete"] = function (d, r) {
    var ids = d.mail_ids || [], kept = [];
    var list = listField("mail", []);
    for (var i = 0; i < list.length; i++) if (ids.indexOf(String(list[i].id)) < 0) kept.push(list[i]);
    X.mail = kept;
  };
  H["Mail.lock"] = H["Mail.unlock"] = function (d, r) {
    var list = listField("mail", []);
    for (var i = 0; i < list.length; i++)
      if (String(list[i].id) === String(d.mail_id)) { list[i].锁定 = d.action === "lock" ? 1 : 0; return; }
    r.code = -1; r.msg = "没有此邮件";
  };

  // --- 晶石迷宫真源状态机（6 张 data_晶石迷宫_* 表 + gdata.迷宫，取代早前的写死条件码/静态样本）---
  function mazeTemplate() {
    var t = templateOf("Maze", "getinfo");
    return (t && t.extra && t.extra.maze_info) || {};
  }
  function ensureMazeState(g) {
    var tpl = mazeTemplate();
    if (!g.迷宫 || typeof g.迷宫 !== "object") g.迷宫 = clone(tpl);
    else {
      for (var k in tpl)
        if (g.迷宫[k] === undefined && k !== "迷宫背包" && k !== "已搜索列表" && k !== "已搜索里程")
          g.迷宫[k] = clone(tpl[k]);
    }
    var mz = g.迷宫;
    if (!mz.爬塔) mz.爬塔 = clone(tpl["爬塔"] || {});
    if (!Array.isArray(mz.迷宫背包)) mz.迷宫背包 = [];
    if (!Array.isArray(mz.已搜索列表)) mz.已搜索列表 = [];
    if (!Array.isArray(mz.已搜索里程)) mz.已搜索里程 = [];
    if (!mz.合成) mz.合成 = clone(tpl["合成"] || {});
    if (!mz.支援信息) mz.支援信息 = clone(tpl["支援信息"] || {});
    if (!mz.战斗状态) mz.战斗状态 = clone(tpl["战斗状态"] || {});
    return mz;
  }
  function mazeState() { return ensureMazeState(S.gdata); }
  function mazeAreas() {
    var out = [], arr = rows("data_晶石迷宫_搜索概率");
    for (var i = 0; i < arr.length; i++)
      if (arr[i]["地区"] && out.indexOf(arr[i]["地区"]) < 0) out.push(arr[i]["地区"]);
    return out;
  }
  function mazeLayerRow(layer) {
    var arr = rows("data_晶石迷宫_层级倍率");
    for (var i = 0; i < arr.length; i++) {
      var p = String(arr[i]["层数区间"] || "").split("-");
      if (p.length === 2 && layer >= num(p[0]) && layer <= num(p[1])) return arr[i];
    }
    return arr[0] || null;
  }
  function mazeBagAdd(spec, mz, weightDelta) {
    var p = String(spec || "").split(",");
    if (p.length < 2) return null;
    var kind = p[0], id = p[1], cnt = num(p[2], 1);
    var item = { 类型: kind, id: id, 物品id: p.slice(0, 3).join(","), 物品名称: itemNameOf(id, kind), 数量: cnt };
    var found = null;
    for (var i = 0; i < mz.迷宫背包.length; i++)
      if (String(mz.迷宫背包[i].id) === String(id) && mz.迷宫背包[i]["类型"] === kind) { found = mz.迷宫背包[i]; break; }
    if (found) found.数量 = num(found.数量) + cnt;
    else mz.迷宫背包.push(item);
    if (weightDelta) mz.迷宫负重 = num(mz.迷宫负重) + cnt * num(weightDelta);
    return item;
  }
  function mazeShopCurrency(kind) {
    return kind === "虹石" ? "4" : (kind === "魂力" ? "6" : "3");
  }
  function mazeShopList() {
    var t = templateOf("Maze", "soulShopList");
    var src = (t && t.extra && t.extra.maze_soul_shop) || [];
    var bought = X["迷宫魂灵已购"] || {};
    var out = [];
    for (var i = 0; i < src.length; i++) {
      var it = clone(src[i]);
      it["今日已购"] = num(bought[it.id]);
      var limit = num(it["每日限购"], 999);
      var spec = String(it["物品id"] || "").split(",");
      it["可购买"] = (limit === 0 || it["今日已购"] < limit)
        && (String(it["兑换消失"]) !== "1" || !bagItem(spec[1], spec[0]));
      out.push(it);
    }
    return out;
  }

  // --- Maze（16 项：12 项状态机真源实现，4 项多人支援保持原服条件码）---
  H["Maze.getinfo"] = function (d, r) {
    var mz = mazeState();
    r.maze_info = clone(mz);
    r.支援信息 = clone(mz.支援信息);
    var t = templateOf("Maze", "getinfo");
    r.maze_sps_cd = num(t && t.extra && t.extra.maze_sps_cd, 0);
  };
  H["Maze.getRank"] = function (d, r) {
    var t = templateOf("Maze", "getRank");
    if (t && t.extra) {
      r.maze_rank_list = clone(t.extra.maze_rank_list || []);
      r.maze_first_reach = clone(t.extra.maze_first_reach || {});
      r.maze_sps_cd = t.extra.maze_sps_cd;
    }
  };
  H["Maze.soulShopList"] = function (d, r) { r.maze_soul_shop = mazeShopList(); };
  H["Maze.setTeam"] = function (d, r) {
    var mz = mazeState();
    var team = d && d.team_data ? d.team_data : d;
    mz["爬塔"].队伍 = clone(team || {});
    r.maze_team = { 结果: true, 队伍: clone(mz["爬塔"].队伍) };
    r.maze_increment_layer = { 当前层: num(mz["爬塔"].当前层, 1), 历史最高层: num(mz["爬塔"].历史最高层), 可探索: !!mz["爬塔"].可探索, 支援信息: clone(mz.支援信息) };
  };
  H["Maze.incrementLayer"] = function (d, r) {
    var mz = mazeState(), t = mz["爬塔"];
    var first = !t.已进入;
    if (first) t.当前层 = Math.max(1, num(t.当前层, 1));
    else t.当前层 = num(t.当前层, 1) + 1;
    t.历史最高层 = Math.max(num(t.历史最高层), num(t.当前层));
    t.已进入 = true;
    t.可探索 = true;
    t.当前状态 = "待选路";
    t.当前地区 = "";
    t.当前事件 = null;
    t.当前敌人 = [];
    t.本场战斗 = null;
    t.饱食度 = 100;
    mz.搜索已生成 = false;
    mz.已搜索列表 = [];
    r.maze_increment_layer = { 当前层: num(t.当前层), 历史最高层: num(t.历史最高层), 可探索: true, 支援信息: clone(mz.支援信息) };
    r.maze_info = clone(mz);
  };
  H["Maze.chooseRoute"] = function (d, r) {
    var mz = mazeState(), t = mz["爬塔"];
    var area = String(d.area || "");
    if (mazeAreas().indexOf(area) < 0) { r.code = -1; r.msg = "无效的地区"; return; }
    t.当前地区 = area;
    t.当前状态 = "待选路";
    t.当前事件 = null;
    mz.搜索已生成 = false;
    mz.已搜索列表 = [];
    var evs = rows("data_晶石迷宫_事件"), ev = null;
    for (var i = 0; i < evs.length; i++) {
      if (String(evs[i]["地区"] || "") !== area) continue;
      if (num(evs[i]["起始层"], 1) > num(t.当前层, 1)) continue;
      if (Math.random() < parseFloat(evs[i]["发生几率"])) { ev = evs[i]; break; }
    }
    if (ev) { t.当前事件 = clone(ev); t.当前状态 = "事件中"; }
    r.result = true;
    r.maze_route = { 地区: area, 当前事件: t.当前事件, event: t.当前事件, prompt: ev ? (ev["提示"] || "") : "" };
    r.maze_info = clone(mz);
  };
  H["Maze.search"] = function (d, r) {
    var mz = mazeState(), t = mz["爬塔"];
    var area = String(d.area || t.当前地区 || "");
    t.当前地区 = area;
    var cfg = rows("data_晶石迷宫_搜索概率"), list = [];
    for (var i = 0; i < cfg.length; i++) {
      if (String(cfg[i]["地区"] || "") !== area) continue;
      if (Math.random() >= parseFloat(cfg[i]["出现概率"])) continue;
      var p = String(cfg[i]["物品id"] || "").split(",");
      list.push({
        id: cfg[i].id,
        物品id: String(cfg[i]["物品id"] || ""),
        类型: p[0] || "材料",
        物品名称: cfg[i]["物品名称"] || itemNameOf(p[1], p[0]),
        收集概率: cfg[i]["收集概率"],
        收集消耗饱食: cfg[i]["收集消耗饱食"],
        饱食消耗: cfg[i]["收集消耗饱食"]
      });
    }
    if (!list.length) { r.code = 1; r.msg = "该地区没有可用的搜索配置"; return; }
    mz.已搜索列表 = list;
    mz.搜索已生成 = true;
    t.当前状态 = "采集";
    mz.已搜索里程.push({ 层: num(t.当前层), 地区: area, 条目数: list.length });
    r.maze_search = clone(list);
    r.maze_info = clone(mz);
  };
  H["Maze.collect"] = function (d, r) {
    var mz = mazeState(), t = mz["爬塔"];
    var idx = num(d.item_index, -1);
    var it = mz.已搜索列表[idx];
    if (!it) { r.code = -1; r.msg = "物品不存在"; return; }
    var ok = Math.random() <= parseFloat(it["收集概率"] || 1);
    t.饱食度 = Math.max(0, num(t.饱食度, 100) - num(it["收集消耗饱食"]));
    if (ok) mazeBagAdd(it["物品id"], mz, 1);
    mz.已搜索列表.splice(idx, 1);
    if (!mz.已搜索列表.length) mz.搜索已生成 = false;
    r.maze_collect = { success: ok, 物品: clone(it), 迷宫负重: num(mz.迷宫负重) };
    r.maze_info = clone(mz);
  };
  H["Maze.useTorch"] = function (d, r) {
    var mz = mazeState(), t = mz["爬塔"];
    var cnt = Math.max(1, num(d.count, 1));
    var torch = null;
    for (var i = 0; i < mz.迷宫背包.length; i++)
      if (String(mz.迷宫背包[i].id) === "33" && mz.迷宫背包[i]["类型"] === "消耗品") { torch = mz.迷宫背包[i]; break; }
    if (!torch || num(torch.数量) < cnt) { r.code = -1; r.msg = "火把不足"; return; }
    torch.数量 = num(torch.数量) - cnt;
    if (torch.数量 <= 0) mz.迷宫背包.splice(mz.迷宫背包.indexOf(torch), 1);
    t.torch_count = num(t.torch_count) + cnt;
    mz.火把增益 = num(mz.火把增益) + cnt;
    r.result = "success";
    r.torch_count = num(t.torch_count);
    r.maze_team = { 结果: true, 队伍: clone(t.队伍) };
    r.maze_info = clone(mz);
  };
  H["Maze.synthesis"] = function (d, r) {
    var mz = mazeState(), t = mz["爬塔"];
    var area = String(d.area || "篝火");
    var slots = Array.isArray(d.slots) ? d.slots : [];
    var formulas = rows("data_晶石迷宫_合成公式");
    var chosen = null;
    for (var i = 0; i < formulas.length; i++) {
      var f = formulas[i];
      if (String(f["区域"] || "") !== area) continue;
      var need = [];
      for (var k = 1; k <= 6; k++) if (f["合成" + k]) need.push(String(f["合成" + k]));
      var got = [];
      for (var s = 0; s < slots.length; s++) {
        var slot = slots[s];
        var key = typeof slot === "object" ? String(slot["物品id"] || ((slot["类型"] || "") + "," + slot.id)) : String(slot);
        got.push(key.split(",").slice(0, 2).join(","));
      }
      if (need.length && got.length === need.length) {
        var a = need.slice().sort().join("|"), b = got.slice().sort().join("|");
        if (a === b) { chosen = f; break; }
      }
    }
    if (!chosen) { r.code = 1; r.msg = "该地区没有可用的搜索配置"; return; }
    for (var k2 = 1; k2 <= 6; k2++) {
      if (!chosen["合成" + k2]) continue;
      var parts = String(chosen["合成" + k2]).split(",");
      for (var b2 = 0; b2 < mz.迷宫背包.length; b2++) {
        var it = mz.迷宫背包[b2];
        if (String(it.id) === parts[1] && (!parts[0] || it["类型"] === parts[0])) {
          it.数量 = num(it.数量) - 1;
          if (it.数量 <= 0) mz.迷宫背包.splice(b2, 1);
          break;
        }
      }
    }
    t.饱食度 = Math.max(0, num(t.饱食度, 100) - num(chosen["消耗饱食"]));
    var produced = mazeBagAdd(chosen["物品id"], mz, 1);
    var build = mz.合成[area] || { 等级: 1, 当前经验: 0, 累计次数: 0, 耐久度: 0 };
    build.累计次数 = num(build.累计次数) + 1;
    build.当前经验 = num(build.当前经验) + 10;
    build.耐久度 = Math.max(0, num(build.耐久度) + num(chosen["耐久影响"]));
    mz.合成[area] = build;
    r.maze_synthesis = { 结果: true, 区域: area, 物品: produced, 合成: clone(build) };
    r.maze_info = clone(mz);
  };
  // 迷宫奖励组统一口径："/" 分隔，末位为概率（缺省 1），真源见层级倍率表与事件表
  function mazeRewardGroups(str) {
    var rew = [];
    var groups = String(str || "").split("/");
    for (var i = 0; i < groups.length; i++) {
      var p = groups[i].split(",");
      if (p.length < 3) continue;
      if (p.length >= 4 && Math.random() > parseFloat(p[3])) continue;
      var kind = p[0], id = p[1], cnt = num(p[2]);
      addBag(id, cnt, kind, itemNameOf(id, kind));
      rew.push({ 类型: kind, id: id, 名称: itemNameOf(id, kind), 数量: cnt });
    }
    return rew;
  }
  H["Maze.submitEvent"] = function (d, r) {
    var mz = mazeState(), t = mz["爬塔"];
    var ev = t.当前事件;
    if (!ev) { r.code = -1; r.msg = "当前没有可提交的事件"; return; }
    var rew = mazeRewardGroups(ev["事件基础获得"]);
    var evType = String(ev["类型"] || "");
    var needFight = evType === "正常遇敌" || evType === "boss战"
      || /进入战斗|发生战斗/.test(String(ev["分支效果1"] || "") + String(ev["分支效果2"] || ""));
    r.result = true;
    r.奖励 = rew;
    r.prompt = String(ev["提示"] || "");
    r.data = { 奖励: rew, nextAction: needFight ? "fight" : "", 提示: r.prompt };
    if (needFight) { t.当前状态 = "待战斗"; r.需要战斗 = true; }
    else { t.当前事件 = null; t.当前状态 = "待选路"; }
    r.maze_info = clone(mz);
  };
  H["Maze.battleResult"] = function (d, r) {
    var mz = mazeState(), t = mz["爬塔"];
    if (!d.enemy_data) { r.code = -1; r.msg = "缺少敌人数据"; return; }
    var lr = mazeLayerRow(num(t.当前层, 1));
    var isBoss = num(t.当前层, 1) % 10 === 0;
    var rewardStr = String(isBoss ? (lr && lr["boss层奖励"]) : (lr && lr["普通层奖励"]) || "");
    var rew = mazeRewardGroups(rewardStr);
    addExp(num(isBoss ? (lr && lr["boss层账号经验"]) : (lr && lr["普通层账号经验"])));
    t.当前状态 = "待选路";
    t.当前事件 = null;
    t.本场战斗 = null;
    r.maze_battle_result = { rewards: rew, 层数: num(t.当前层), 是否Boss: isBoss };
    r.奖励 = rew;
    r.maze_info = clone(mz);
  };
  H["Maze.reset"] = function (d, r) {
    var mz = mazeState();
    var tpl = mazeTemplate();
    mz["爬塔"] = clone(tpl["爬塔"] || {});
    mz.迷宫背包 = [];
    mz.已搜索列表 = [];
    mz.已搜索里程 = [];
    mz.迷宫负重 = 0;
    mz.搜索已生成 = false;
    mz.火把增益 = 0;
    mz.合成 = clone(tpl["合成"] || {});
    r.result = "success";
    r.reason = "maze-reset";
    r.maze_info = clone(mz);
  };
  H["Maze.soulShopBuy"] = function (d, r) {
    var list = mazeShopList(), it = null;
    for (var i = 0; i < list.length; i++) if (String(list[i].id) === String(d.id)) { it = list[i]; break; }
    if (!it) { r.code = -1; r.msg = "物品不存在"; return; }
    if (!it["可购买"]) { r.code = -1; r.msg = "兑换次数已达上限"; return; }
    var cnt = Math.max(1, num(d.count, 1));
    var cur = mazeShopCurrency(it["类型"]);
    var cost = num(it["价格"]) * cnt;
    if (!payCost(r, "货币", cur, cost)) { r.code = -1; r.msg = "兑换货币不足"; return; }
    var spec = String(it["物品id"] || "").split(",");
    var rew = [{ 类型: spec[0], id: spec[1], 名称: itemNameOf(spec[1], spec[0]), 数量: num(spec[2], 1) * cnt }];
    addRewardList(rew);
    var bought = X["迷宫魂灵已购"] || (X["迷宫魂灵已购"] = {});
    bought[it.id] = num(bought[it.id]) + cnt;
    r.奖励 = rew;
    r.maze_soul_shop_buy = { 结果: true, id: it.id, 数量: cnt };
    r.maze_soul_shop = mazeShopList();
  };
  H["Maze.applyGuildSupport"] = function (d, r) {
    if (!X.guild) { r.code = -1; r.msg = "未加入公会，无法发起支援"; }
  };
  H["Maze.helpGuildSupport"] = function (d, r) {
    if (!X.guild) { r.code = -1; r.msg = "未加入公会，无法进行支援"; }
  };

  // --- Patrol（野外巡逻，按原服条件码）---
  H["Patrol.start"] = function (d, r) {
    var hs = [String(d.hero1 || ""), String(d.hero2 || ""), String(d.hero3 || "")].filter(function (x) { return x && x !== "0"; });
    var seen = {};
    for (var i = 0; i < hs.length; i++) {
      if (seen[hs[i]]) { r.code = -1; r.msg = "只能放置不同的角色"; return; }
      seen[hs[i]] = 1;
    }
    var valid = row("data_放置_野外巡逻", d.area_name, "地点名");
    if (!valid) { r.code = -1; r.msg = "无效的地区"; return; }
    X.patrol = X.patrol || {};
    X.patrol[String(d.area_name)] = { 英雄: hs, 开始时间: now() };
  };
  H["Patrol.callback"] = function (d, r) {
    var area = String(d.area_name || "舍间");
    X.patrol = X.patrol || {};
    if (!X.patrol[area]) {
      // 原服在 callback 对未派遣区域仍返回结算成功（空收益），与 reward 的「该地点尚未挂机」不同
      return;
    }
    var rew = [{ 类型: "货币", id: "3", 名称: "金币", 数量: 100 }];
    addRewardList(rew); r.奖励 = rew;
    X.patrol[area].开始时间 = now();
  };
  H["Patrol.reward"] = function (d, r) {
    var area = String(d.area_name || "舍间");
    X.patrol = X.patrol || {};
    if (!X.patrol[area]) { r.code = -1; r.msg = "该地点尚未挂机"; return; }
    var def = row("data_放置_野外巡逻", area, "地点名") || rows("data_放置_野外巡逻")[0];
    var rew = def && def.产出金币 ? [{ 类型: "货币", id: "3", 名称: "金币", 数量: num(String(def.产出金币).split(",")[2]) }] : [];
    addRewardList(rew); r.奖励 = rew;
    X.patrol[area].开始时间 = now();
  };

  // --- PayShop（单机点击即完成付费：立即生成已发货订单、发奖、累计积分与月卡权益）---
  // 原服统计含 总计/月/周/日 四档，服务端按自然日/周一/自然月清零短周期；
  // 旧版从不轮换，导致「本日剩余抽取次数」「月卡奖励日」显示与实际累计不符。
  function rotateCounters() {
    var g = S.gdata;
    if (!g || !g.统计) return;
    var ds = todayStr(), wk = weekKeyOf(), mo = ds.slice(0, 7);
    var dayChanged = X.counter_day !== ds, weekChanged = X.counter_week !== wk, monthChanged = X.counter_month !== mo;
    if (!dayChanged && !weekChanged && !monthChanged) return;
    X.counter_day = ds; X.counter_week = wk; X.counter_month = mo;
    for (var k in g.统计) {
      var c = g.统计[k];
      if (!c || typeof c !== "object") continue;
      if (dayChanged) c.日 = 0;
      if (weekChanged) c.周 = 0;
      if (monthChanged) c.月 = 0;
    }
  }
  function bumpCounter(title, delta) {
    rotateCounters();
    var g = S.gdata;
    var d = num(delta, 1);
    var c = g.统计[title] || { 总计: 0, 月: 0, 周: 0, 日: 0 };
    c.总计 = num(c.总计) + d; c.月 = num(c.月) + d; c.周 = num(c.周) + d; c.日 = num(c.日) + d;
    g.统计[title] = c;
  }
  function counterAdd(title, delta) { bumpCounter(title, delta); }
  // 原服影子玩家 Pvp.getOpponent 真源：按对手 id 取对手资料与英雄阵容
  function pvpOpponent(id) {
    var t = templateOf("Pvp", "getOpponent");
    var list = t && t.extra && t.extra.list ? t.extra.list : [];
    for (var i = 0; i < list.length; i++)
      if (list[i] && list[i]["资料"] && String(list[i]["资料"].id) === String(id)) return list[i];
    return null;
  }
  function pvpGradeOf(score) {
    var tbl = rows("data_竞技场");
    for (var i = 0; i < tbl.length; i++) {
      var lo = num(tbl[i]["分数段下限"], -1), hi = num(tbl[i]["分数段上限"], -1);
      if (lo >= 0 && hi >= 0 && score >= lo && score <= hi) return tbl[i];
    }
    return null;
  }
  function rewardName(kind, id) {
    if (kind === "货币") return String(id) === "3" ? "金币" : String(id) === "4" ? "虹石" : ("货币" + id);
    if (kind === "经验" || kind === "账号经验") return "经验";
    var tables = ["data_物品_道具", "data_物品_特殊商品", "data_物品_送礼物品", "data_物品_装备", "data_角色"];
    for (var i = 0; i < tables.length; i++) {
      var it = row(tables[i], id);
      if (it) return it["物品名称"] || it["名称"] || it["道具名称"] || (kind + id);
    }
    return kind + id;
  }
  function grantPayReward(str) {
    var list = addRewardString(str);
    for (var i = 0; i < list.length; i++) list[i]["名称"] = rewardName(list[i]["类型"], list[i]["id"]);
    X.pay_pending = X.pay_pending || [];
    for (var j = 0; j < list.length; j++) X.pay_pending.push(clone(list[j]));
    return list;
  }
  function orderInfoOf(payId, payName, payMoney, productType, productId) {
    var p = S.gdata.资料;
    var pid = String(p.id || "offline");
    var dstr = new Date();
    function pad(n) { return n < 10 ? "0" + n : String(n); }
    var stamp = dstr.getFullYear() + "-" + pad(dstr.getMonth() + 1) + "-" + pad(dstr.getDate()) +
      " " + pad(dstr.getHours()) + ":" + pad(dstr.getMinutes()) + ":" + pad(dstr.getSeconds());
    return {
      order_id: "OFF" + pid + now() + rand(10000),
      pay_id: String(payId), pay_name: payName || "", pay_money: String(payMoney || 0),
      player_id: pid, player_name: p.名字 || "", product_type: productType,
      product_id: String(productId || payId), product_desc: "", state: "已发货",
      account: (S.account && S.account.account) || "offline_player", server_id: 1,
      callback_time: stamp, channel: "beta", channel_order: "0000000",
      roleInfo: {
        serverID: 1, serverName: "离线单机", gameRoleName: p.名字 || "",
        gameRoleID: pid, roleCreateTime: "", gameUserLevel: String(num(p.等级, 1)),
        vipLevel: 0, gameBalance: "虹石", partyName: p.公会名称 || ""
      }
    };
  }
  function addPayPoints(payId) {
    var pay = row("data_付费项", payId);
    var p = S.gdata.资料;
    p.充值累计积分 = num(p.充值累计积分) + Math.floor(num(pay && pay.充值金额) / 100);
  }
  function giftById(gid) {
    return row("data_商城_礼包", gid) || row("data_up角色_礼包", gid) ||
      (function () {
        var pay = row("data_付费项", gid);
        return pay ? (row("data_商城_礼包", pay.id, "付费项id") || row("data_up角色_礼包", pay.id, "付费项id")) : null;
      })();
  }
  H["PayShop.Charge"] = function (d, r) {
    var cid = num(d.charge_id);
    var it = row("data_商城_充值", cid) || row("data_商城_充值", cid, "付费项id");
    var pay = row("data_付费项", it ? it["付费项id"] : cid) || row("data_付费项", cid);
    if (!it) { r.code = -1; r.msg = "找不到指定的充值档位"; return; }
    var first = String(S.gdata.资料.首充标记 || "否") !== "是";
    var str = first ? it["首充获得"] : it["普通获得"];
    if (first) S.gdata.资料.首充标记 = "是";
    addPayPoints(it["付费项id"] || cid);
    var rew = grantPayReward(str);
    r.奖励 = rew;
    r.orderInfo = orderInfoOf(pay ? pay.id : it["付费项id"], pay ? pay["文本备注"] : "",
      pay ? pay["充值金额"] : 0, "充值", it["付费项id"] || cid);
  };
  // 礼包限购真源 data_商城_礼包「限购次数1」与「可购」字段：
  // 月卡权益 5002 在购买后真源返回 可购="否"，旧版把所有礼包写死「是」导致月卡每次都能重买。
  function isMonthCardGift(it) {
    return it && (String(it.id) === "5002" || String(it["付费项id"]) === "102");
  }
  function giftCanBuy(it) {
    if (!it) return false;
    if (isMonthCardGift(it)) return num(S.gdata.资料.月卡剩余天数, 0) <= 0;
    var lim = num(it["限购次数1"], 0);
    if (lim > 0) {
      X.gift_bought = X.gift_bought || {};
      if (num(X.gift_bought[String(it.id)], 0) >= lim) return false;
    }
    return true;
  }
  H["PayShop.PayMouthCard"] = function (d, r) {
    var p = S.gdata.资料;
    if (num(p.月卡剩余天数, 0) > 0) { r.code = -1; r.msg = "月卡生效中，无需重复购买"; return; }
    p.月卡剩余天数 = 30;
    X["月卡奖励日期"] = "";
    bumpCounter("购买月卡");
    addPayPoints(102);
    var rew = grantPayReward(dictValue("月卡购买奖励", "货币,4,300"));
    r.奖励 = rew;
    r.orderInfo = orderInfoOf(102, "月卡（30天）", 3000, "月卡", 5002);
  };
  H["PayShop.payGift"] = function (d, r) {
    var it = giftById(d.gift_id);
    if (!it) { r.code = -1; r.msg = "找不到指定的礼包"; return; }
    if (!giftCanBuy(it)) { r.code = -1; r.msg = "该礼包已达限购次数"; return; }
    var pay = row("data_付费项", it["付费项id"]);
    X.gift_bought = X.gift_bought || {};
    X.gift_bought[String(it.id)] = num(X.gift_bought[String(it.id)], 0) + 1;
    addPayPoints(it["付费项id"]);
    var rew = grantPayReward(it["礼包内容"]);
    r.奖励 = rew;
    r.orderInfo = orderInfoOf(it["付费项id"], pay ? pay["文本备注"] : (it["礼包名称"] || ""),
      pay ? pay["充值金额"] : 0, "商城", it.id);
  };
  H["PayShop.checkPay"] = function (d, r) {
    var pending = X.pay_pending || [];
    X.pay_pending = [];
    r.奖励 = clone(pending);
    if (pending.length) r.orderInfo = orderInfoOf(0, "离线支付完成", 0, "发货", 0);
  };
  H["PayShop.getCharge"] = function (d, r) {
    var list = [];
    var rowsC = rows("data_商城_充值");
    var first = String(S.gdata.资料.首充标记 || "否") === "是" ? "是" : "否";
    for (var i = 0; i < rowsC.length; i++) {
      var c = clone(rowsC[i]); c["首充"] = first; list.push(c);
    }
    r.充值列表 = list;
  };
  H["PayShop.getChargeGift"] = function (d, r) {
    var list = [];
    var rowsG = rows("data_商城_礼包");
    for (var i = 0; i < rowsG.length; i++) {
      var g = clone(rowsG[i]);
      g["可购"] = giftCanBuy(g) ? "是" : "否";
      g["类型"] = "礼包";
      list.push(g);
    }
    r.礼包列表 = list;
  };
  H["PayShop.listReward"] = function (d, r) {
    var points = num(S.gdata.资料.充值累计积分);
    var got = X.pay_got_rewards || {};
    var list = [];
    var rowsR = rows("data_累计充值");
    for (var i = 0; i < rowsR.length; i++) {
      var it = clone(rowsR[i]);
      it.state = got[String(it.id)] ? 1 : (points >= num(it.积分) ? 0 : -1);
      list.push(it);
    }
    r.累计积分列表 = list;
  };
  H["PayShop.getReward"] = function (d, r) {
    var it = row("data_累计充值", d.id);
    if (!it) { r.code = -1; r.msg = "找不到指定的礼包"; return; }
    X.pay_got_rewards = X.pay_got_rewards || {};
    if (X.pay_got_rewards[String(it.id)]) { r.code = -1; r.msg = "已领取该奖励"; return; }
    if (num(S.gdata.资料.充值累计积分) < num(it.积分)) { r.code = -1; r.msg = "充值积分不足"; return; }
    X.pay_got_rewards[String(it.id)] = 1;
    var rew = grantPayReward(it["礼包内容"]);
    r.奖励 = rew;
  };

  // --- Player（补充未特判项）---
  H["Player.updateGlobalReward"] = function (d, r) {
    if (!r.全局奖励) r.全局奖励 = clone(S.gdata.全局奖励 || {});
  };
  H["Player.getRegDate"] = function (d, r) {
    if (!r.regdate) r.regdate = S.account.regdate || todayStr();
  };
  H["Player.finishGuide"] = function (d, r) {
    var t = d.guide && typeof d.guide === "object" ? String(d.guide.title || "") : String(d.guide || "");
    if (!t) return;
    if (!Array.isArray(S.gdata.引导)) S.gdata.引导 = [];
    for (var i = 0; i < S.gdata.引导.length; i++) {
      var it = S.gdata.引导[i];
      if (typeof it === "string") { S.gdata.引导[i] = { title: it }; it = S.gdata.引导[i]; }
      if (it && it.title === t) return;
    }
    S.gdata.引导.push({ title: t });
  };
  H["Player.getGlobalReward"] = function (d, r) {
    // 原服样本 code=0 且无奖励字段；仅当存档中配置了对应 key 的全局奖励且未领取时发放
    var rew = [];
    var list = Array.isArray(S.gdata.全局奖励) ? S.gdata.全局奖励 : [];
    for (var i = 0; i < list.length; i++)
      if (String(list[i].key || list[i].名称) === String(d.key) && !list[i].已领取) {
        rew = addRewardString(list[i].奖励 || "");
        list[i].已领取 = 1;
        break;
      }
    r.奖励 = rew;
  };
  H["Player.rewardMonthCard"] = function (d, r) { monthCardDailyReward(r); };
  H["Player.resetPwd"] = function (d, r) { S.account.pwd = String(d.pwd || "123456"); };
  H["Player.logout"] = function (d, r) { if (!r.offline_list) r.offline_list = []; };
  H["Player.clearPvpState"] = function (d, r) {};
  H["Player.getInviteFriendsCount"] = function (d, r) { if (r.invite_friends_count === undefined) r.invite_friends_count = 0; };
  H["Player.addInviter"] = function (d, r) { if (!r.充值列表) r.充值列表 = listField("recharge_list", []); };
  H["Player.deleteInviter"] = function (d, r) {
    if (!X.inviter) { r.code = -1; r.msg = "该玩家未绑定邀请人"; return; }
    X.inviter = null;
  };
  H["Player.getOfflineTaskReward"] = function (d, r) {};
  H["Player.validateIdCard"] = function (d, r) {
    if (String(d.idcard || "") !== String(S.account.idcard || "")) { r.code = -1; r.msg = "身份证码有误，请重试"; }
  };
  H["Player.clearAccount"] = function (d, r) { if (!r.礼包列表) r.礼包列表 = listField("gift_list", []); };

  // --- Pvp（按客户端真实调用链：对面阵容 -> 设置攻击队伍 -> 挑战 -> 结算 -> 记录/商店/补充次数）---
  H["Pvp.getOpponent"] = H["Pvp.getRank"] = function (d, r) {};
  H["Pvp.getRecord"] = function (d, r) { r.list = clone(X.pvp_records || []); };
  H["Pvp.challenge"] = function (d, r) {
    var c = S.gdata.统计["竞技场次数"] || { 日: 0 };
    if (num(c.日) < 1) { r.code = -1; r.msg = "挑战次数不足"; return; }
    // 客户端 CTeam.getTeamData(e) 直接以 gdata.队伍[e] 索引：攻击队伍序号=6、防守队伍序号=5
    var attackNo = num((row("data_字典", 36, "id") || {}).dict_value, 6);
    var team = (S.gdata.队伍 || [])[attackNo] || [];
    var has = false;
    for (var i = 0; i < team.length; i++) if (team[i] && num(team[i]) > 0) { has = true; break; }
    if (!has) { r.code = -1; r.msg = "请先设置挑战队伍"; return; }
    counterAdd("竞技场次数", -1);
    var tid = String("PVP" + now() + rand(100000));
    X.pvp_challenge = {
      taskid: tid, challenger: d.challenger || S.gdata.资料.id,
      defender: d.defender, 开始时间: now()
    };
    r.taskid = tid;
    if (!r.pvp_list) r.pvp_list = listField("pvp_list", rows("data_竞技场_机器人_站位"));
  };
  H["Pvp.fightResult"] = function (d, r) {
    if (!X.pvp_challenge) { r.code = -1; r.msg = "没有进行中的竞技场"; return; }
    var ch = X.pvp_challenge;
    X.pvp_challenge = null;
    var win = String(d.result) === "win" || num(d.result) === 1;
    var p = S.gdata.资料;
    var oldScore = num(p.竞技场积分);
    var grade = pvpGradeOf(oldScore);
    var addScore = win ? num((grade && grade["每场胜利获得积分"]) || 16, 16) : 0;
    var coinStr = win ? ((grade && grade["每场胜利获得竞技币"]) || "货币,1,2")
                      : ((grade && grade["失败获得竞技币"]) || "货币,1,1");
    var cp = String(coinStr).split(",");
    var coinCnt = num(cp[2], win ? 2 : 1);
    var newScore = oldScore + addScore;
    p.竞技场积分 = newScore;
    var ng = pvpGradeOf(newScore);
    if (ng && ng.段位) p.竞技场段位 = ng.段位;
    addBag(1, coinCnt, "货币", "竞技币");
    // UIFightWin.beginPvpAni 直接读 原积分/新积分/奖励[0].数量
    r.原积分 = oldScore;
    r.新积分 = newScore;
    r.奖励 = [{ 类型: "货币", id: "1", 名称: "竞技币", 数量: coinCnt }];
    r.taskid = d.taskid || ch.taskid;
    var opp = pvpOpponent(ch.defender) || {};
    X.pvp_records = X.pvp_records || [];
    X.pvp_records.unshift({
      challenger: ch.challenger, defender: ch.defender,
      challenger_data: { 资料: clone(p), 英雄: clone(S.gdata.英雄 || []) },
      defender_data: {
        资料: clone(opp["资料"] || { id: ch.defender, 名字: "对手", 头像: "1", 竞技场积分: newScore }),
        英雄: clone(opp["英雄"] || [])
      },
      result: win ? "win" : "lose", fight_time: now()
    });
    if (X.pvp_records.length > 50) X.pvp_records.length = 50;
  };
  H["Pvp.exchange"] = function (d, r) {
    var it = row("data_竞技场_商店", d.id);
    if (!it) { r.code = -1; r.msg = "物品不存在"; return; }
    var cnt = Math.max(1, num(d.count, 1));
    X.pvp_exchanged = X.pvp_exchanged || {};
    var bought = num(X.pvp_exchanged[String(d.id)], 0);
    if (bought + cnt > num(it["限购数量"], 1)) { r.code = -1; r.msg = "兑换次数已达上限"; return; }
    var price = String(it["价格"] || "").split(",");
    if (!payCost(r, "货币", price[1] || 1, num(price[2]) * cnt)) return;
    X.pvp_exchanged[String(d.id)] = bought + cnt;
    var list = parseReward(it["物品"]);
    for (var j = 0; j < list.length; j++) list[j]["数量"] = num(list[j]["数量"]) * cnt;
    addRewardList(list);
    r.奖励 = list;
  };
  H["Pvp.buyPvpTimes"] = H["Pvp.buyPvpTimesByDiamond"] = function (d, r) {
    var used = num((S.gdata.统计["竞技场虹石补充次数"] || {}).日, 0);
    if (used >= 16) { r.code = -1; r.msg = "今日虹石补充次数已达上限"; return; }
    var dict = row("data_字典", 21, "id");
    var prices = dict ? String(dict.dict_value).split(",") : ["10"];
    var cost = num(prices[Math.min(used, prices.length - 1)], 10);
    if (!payCost(r, "货币", 4, cost)) { r.code = -1; r.msg = "不足"; return; }
    bumpCounter("竞技场虹石补充次数", 1);
    counterAdd("竞技场次数", 1);
  };
  H["Pvp.exchangePvpTimes"] = H["Pvp.exchangePvpTimesByTicket"] = function (d, r) {
    var cnt = Math.max(1, num(d.count, 1));
    var used = num((S.gdata.统计["竞技场券补充次数"] || {}).日, 0);
    if (used + cnt > 8) { r.code = -1; r.msg = "竞技场挑战券不足"; return; }
    if (!payCost(r, "消耗品", 8, cnt)) { r.code = -1; r.msg = "竞技场挑战券不足"; return; }
    bumpCounter("竞技场券补充次数", cnt);
    counterAdd("竞技场次数", cnt);
  };

  // --- Shop ---
  function isCoinShop(d) {
    var t = String(d && d.type);
    return t === "1" || t === "金币" || t === "coin";
  }
  function ensureShopLists(g) {
    if (!g) return;
    function build(table, bought) {
      var out = [], src = rows(table);
      for (var i = 0; i < src.length; i++) {
        var it = clone(src[i]);
        var lim = Math.max(0, num(it.限购次数) - num(bought && bought[String(it.id)]));
        it.限购次数 = lim;
        it.可购买 = lim;
        it.折扣 = it.限时折扣 ? 1 : 0;
        out.push(it);
      }
      return out;
    }
    g.金币商店 = build("data_商店_金币", X.shop_bought_coin);
    g.虹石商店 = build("data_商店_虹石", X.shop_bought_gem);
  }
  H["Shop.getItems"] = function (d, r) {
    r.list = clone(isCoinShop(d) ? S.gdata.金币商店 : S.gdata.虹石商店);
  };
  H["Shop.refresh"] = function (d, r) {
    if (!payCost(r, "货币", 4, 50)) { r.code = 40004; r.msg = "道具数量不足"; return; }
    X.shop_bought_coin = {};
    X.shop_bought_gem = {};
    ensureShopLists(S.gdata);
    r.list = clone(isCoinShop(d) ? S.gdata.金币商店 : S.gdata.虹石商店);
    // 剩余刷新时间在原服成功响应中给出，由 applyExtra 补齐
  };
  H["Shop.buy"] = H["Shop.buyItem"] = function (d, r) {
    var coin = isCoinShop(d);
    var table = coin ? "data_商店_金币" : "data_商店_虹石";
    var it = row(table, d.id);
    if (d.action === "buyItem" && !it) { r.code = -1; r.msg = "找不到商品项"; return; }
    if (!it) { r.code = -1; r.msg = "没有购买次数了"; return; }
    var bought = coin ? (X.shop_bought_coin = X.shop_bought_coin || {}) : (X.shop_bought_gem = X.shop_bought_gem || {});
    if (num(it.限购次数) - num(bought[String(it.id)]) < 1) { r.code = -1; r.msg = "没有购买次数了"; return; }
    var price = String(it.限时折扣 || it.原价 || "").split(",");
    if (!payCost(r, "货币", price[1] || (coin ? 3 : 4), num(price[2]))) return;
    bought[String(it.id)] = num(bought[String(it.id)]) + Math.max(1, num(d.count, 1));
    ensureShopLists(S.gdata);
    addRewardString(it.物品id);
    r.奖励 = parseReward(it.物品id);
  };

  // --- Task ---
  H["Task.getRewardTaskList"] = function (d, r) {
    // 任务_悬赏 / 注册天数 由原服真源模板补齐（applyExtra），不覆盖为猜测值
  };
  H["Task.finishMainLine"] = function (d, r) {
    var t = row("data_任务_主线", d.task_id);
    if (!t) { r.code = -1; r.msg = "数据异常，请联系管理员"; return; }
    addRewardString(t.奖励);
    r.奖励 = parseReward(t.奖励);
  };
  H["Task.rewardActivity"] = H["Task.rewardSuccess"] = function (d, r) {
    var want = String(d.task_id || d.id);
    var arr = rows("data_任务_活动"), t = null;
    for (var i = 0; i < arr.length; i++) if (String(arr[i].id) === want) { t = arr[i]; break; }
    // 悬赏任务（新人悬赏/每日悬赏）来自原服 Task.getRewardTaskList 真源 extra，不在 data_任务_活动 表
    if (!t) {
      var tpl = templateOf("Task", "getRewardTaskList");
      var bounties = (tpl && tpl.extra && tpl.extra["任务_悬赏"]) || [];
      for (i = 0; i < bounties.length; i++) if (String(bounties[i].id) === want) { t = bounties[i]; break; }
    }
    if (!t) { r.code = -1; r.msg = "数据异常，请联系管理员"; return; }
    r.奖励 = addRewardString(t.奖励);
    // 客户端按「领取_任务_活动_<id>」日计数判定该档悬赏是否已领取
    bumpCounter("领取_任务_活动_" + t.id, 1);
  };

  // --- Team ---
  H["Team.getTeam"] = function (d, r) {
    // 客户端只在竞技场调用：把 e.data 直接作为 xfx.Main.pvp_data，
    // UIFightMain.showPos 按位置读 _[i].英雄id 创建 Hero<id> 战斗单位，
    // 因此必须返回对手防守英雄的完整数据对象数组（按队伍位置 0..4 排布）。
    var opp = pvpOpponent(d.opponent_id);
    if (!opp || !opp["英雄"]) { r.data = null; return; }
    var byInst = {};
    for (var i = 0; i < opp["英雄"].length; i++) {
      var h = opp["英雄"][i];
      if (h && h.id) byInst[String(h.id)] = h;
    }
    var team = opp["队伍"] || {};
    var out = [null, null, null, null, null];
    for (var k = 0; k < 5; k++) {
      var inst = team[String(k)];
      if (inst && byInst[String(inst)]) out[k] = clone(byInst[String(inst)]);
    }
    if (!out.some(function (x) { return !!x; })) {
      for (var j = 0; j < Math.min(5, opp["英雄"].length); j++) out[j] = clone(opp["英雄"][j]);
    }
    r.data = out;
  };
  H["Team.save"] = function (d, r) {};
  H["Team.setup"] = H["Team.setup_save"] = function (d, r) {
    // CTeam.getTeamData(e) 直接读 gdata.队伍[e]，队伍编号不作 -1 偏移
    var no = Math.max(1, Math.min(6, num(d.team_no !== undefined ? d.team_no : d.no, 1)));
    var g = S.gdata;
    g.队伍 = Array.isArray(g.队伍) ? g.队伍 : [];
    var src = Array.isArray(d.team) ? d.team : [0, 0, 0, 0, 0];
    var team = [0, 0, 0, 0, 0], seen = {};
    for (var i = 0; i < 5; i++) {
      var id = String(src[i] && src[i] !== "0" ? src[i] : 0);
      if (id === "0") continue;
      if (!heroById(id) && /^[0-9]+$/.test(id)) {
        // 兼容旧存档/测试请求中直接填配置表 英雄id 的情况：映射到同名实例
        for (var h = 0; h < g.英雄.length; h++)
          if (String(g.英雄[h].英雄id) === id) { id = String(g.英雄[h].id); break; }
      }
      if (heroById(id) && !seen[id]) { team[i] = id; seen[id] = true; }
    }
    // 同一实例不得同时存在于多支队伍，避免队列互相覆盖吞数据
    for (var t = 1; t <= 6; t++) {
      if (t === no || !Array.isArray(g.队伍[t])) continue;
      for (var k = 0; k < g.队伍[t].length; k++)
        if (seen[String(g.队伍[t][k])]) g.队伍[t][k] = 0;
    }
    g.队伍[no] = team;
  };

  function handleInner(server, action, data) {
    data = data || {};
    var resp = { code: 0, server: server, action: action, st: now(), request: data, 奖励: [], 扣减: [] };
    var g = S.gdata;

    if (server === "Index" && action === "index") {
      resp.msg = "welcome";
      resp.sysdata = SYSDATA;
      resp.serverlist = [{ name: "离线单机", server_id: 1, state: "空闲" }];
      return resp;
    }
    if (server === "Player" && (action === "loginChannel" || action === "login" || action === "reg")) {
      resp.game_account = clone(S.account);
      return resp;
    }
    if (server === "Player" && (action === "entergame" || action === "reEntergame")) {
      resp.gdata = clone(g);
      resp.task_list = clone(S.task_list);
      resp.branch_list = clone(S.branch_list);
      resp.friend_list = clone(S.friend_list);
      resp.activity_list = clone(S.activity_list);
      return resp;
    }
    if (server === "Game" && action === "coinDraw") { var r1 = gacha(data.times, "coin"); for (var k in r1) resp[k] = r1[k]; return resp; }
    if (server === "Game" && action === "diamondDraw") { var r2 = gacha(data.times, "diamond"); for (var k2 in r2) resp[k2] = r2[k2]; return resp; }
    // 招募令（单抽券）UP 池单抽：客户端 bindMessage("Game","getUpHero") 读取 t.奖励 中的「宝宝」头像
    if (server === "Game" && action === "getUpHero") {
      var r3 = gacha(1, "ticket", "up");
      for (var k3 in r3) resp[k3] = r3[k3];
      return resp;
    }
    if (server === "Game" && action === "addCount") {
      var ckey = String(data.key || "");
      if (ckey) {
        var c = g.统计[ckey] || { 总计: 0, 月: 0, 周: 0, 日: 0 };
        c.总计 = num(c.总计) + 1; c.月 = num(c.月) + 1; c.周 = num(c.周) + 1; c.日 = num(c.日) + 1;
        g.统计[ckey] = c;
      }
      resp.玩家资料 = clone(g.资料);
    }
    if (server === "Game" && action === "storyReward") {
      // 原服样本 Game.storyReward 无奖励字段，但客户端 UIReward.onBind 仅在奖励非空时
      // 触发 _isStoryReward=false + GNewPlayerGuide.next()；故返回补偿奖励以保证剧情节点推进。
      var sname = String(data.name || "story1");
      var coin = 100 + 20 * Math.max(0, ["story1", "story2", "story3", "story4"].indexOf(sname));
      addBag(3, coin, "金币", "金币");
      addExp(20);
      resp.奖励 = [{ 类型: "货币", id: "3", 名称: "金币", 数量: coin }, { 类型: "经验", id: "1", 名称: "经验", 数量: 20 }];
      resp.gdata = clone(g);
      return resp;
    }
    if (server === "Game" && action === "getPlayerInfo") {
      var pi = clone(g.资料);
      if (X.guild && X.guild.名称) pi.公会名称 = X.guild.名称;
      if (pi.竞技场积分 === undefined) pi.竞技场积分 = 0;
      if (pi.自我介绍 === undefined) pi.自我介绍 = "";
      resp.data = { 资料: pi, 队伍: clone(g.队伍 || []) };
      return resp;
    }
    if (server === "Gate" && (action === "win" || action === "battleResult" || action === "fightResult")) {
      // 客户端 CGate.win 发送 gate_id / team_no / star / sec / survival / death / task / mvp
      var sid = num(data.gate_id !== undefined ? data.gate_id : (data.stage_id || data.id || data.level), 0);
      var st = row("data_关卡", sid);
      if (!st) { resp.code = -1; resp.msg = "找不到指定关卡"; return resp; }
      var gateType = st["关卡类型"] || "普通";
      var tasks = Array.isArray(data.task) && data.task.length ? data.task.slice()
        : [1, num(data.star, 1) >= 2 ? 1 : 0, num(data.star, 1) >= 3 ? 1 : 0];
      var star = num(data.star, tasks.filter(function (x) { return num(x) === 1; }).length);
      // 按 data_关卡 真源发放金币/账号经验/角色经验/装备/道具/星级通关奖励
      resp.奖励 = gateRewards(st, star);
      // CGate.isGateOpened / getGateStarList / showFirstPassOpenTips 均读 gdata.关卡[类型][gate_id]
      g.关卡 = g.关卡 || {};
      g.关卡[gateType] = g.关卡[gateType] || {};
      var prev = g.关卡[gateType][sid];
      var isFirst = !prev;
      g.关卡[gateType][sid] = {
        任务: tasks,
        星级: Math.max(num(prev && prev.星级), star),
        首次通关: isFirst,
        通关次数: num(prev && prev.通关次数) + 1
      };
      if (gateType === "普通") g.资料.普通关卡ID = Math.max(num(g.资料.普通关卡ID, 1), sid + 1);
      else if (gateType === "困难") g.资料.困难关卡ID = Math.max(num(g.资料.困难关卡ID, 0), sid);
      return resp;
    }
    if (server === "Activity" && action === "Sign") {
      if (X["签到日期"] === todayStr()) {
        resp.code = -1; resp.msg = "今日已签到"; return resp;
      }
      X["签到日期"] = todayStr();
      var day = num(g.资料.签到天数) + 1;
      var signTbl = findTable("data_账号_签到");
      var signRow = null;
      for (var si = 0; si < signTbl.length; si++)
        if (String(signTbl[si].类型) === "普通" && num(signTbl[si].天数) === day) { signRow = signTbl[si]; break; }
      var list = [];
      if (signRow && signRow.获得奖励) {
        var rp = String(signRow.获得奖励).split(",");
        if (rp.length >= 3) {
          var rk = rp[0], rid = rp[1], rcnt = num(rp[2]);
          var rname = itemNameOf(rid, rk);
          addBag(rid, rcnt, rk, rname);
          list.push({ 类型: rk, id: rid, 名称: rname, 数量: rcnt });
        }
      } else {
        addBag(3, 100, "货币", "金币");
        list.push({ 类型: "货币", id: "3", 名称: "金币", 数量: 100 });
      }
      g.资料.签到 = num(g.资料.签到) + 1;
      g.资料.签到天数 = day;
      resp.奖励 = list;
      return resp;
    }
    if (server === "Building" && (action === "startUpgrade" || action === "upgrade")) {
      var bname = data.name || data.building || data.id;
      if (bname && g.建筑[bname]) g.建筑[bname].等级 = num(g.建筑[bname].等级) + 1;
      resp.gdata = clone(g);
      return resp;
    }
    if (server === "Player" && action === "refreshPhysical") {
      g.资料.体力 = num(g.资料.体力, 20);
      g.资料.体力上限 = num(g.资料.体力上限, 20);
      resp.gdata = clone(g);
      return resp;
    }
    if (server === "Hero" && (action === "upgradeFeeling" || action === "setReliabilityTrue")) {
      var hid = String(data.name || data.hero_id || "");
      for (var hi = 0; hi < g.英雄.length; hi++)
        if (String(g.英雄[hi].id) === hid) {
          g.英雄[hi].信赖度 = num(g.英雄[hi].信赖度) + num(data.val, 1);
          break;
        }
      resp.gdata = clone(g);
      return resp;
    }
    if (server === "Player" && action === "setNewPlayerStep") { g.资料.新手步骤 = String(data.step || ""); return resp; }
    if (server === "Player" && action === "finishGuide") {
      var gt = data.guide && typeof data.guide === "object" ? String(data.guide.title || "") : String(data.guide || "");
      if (!Array.isArray(g.引导)) g.引导 = [];
      var foundGuide = false;
      for (var gi = 0; gi < g.引导.length; gi++) {
        var git = g.引导[gi];
        if (typeof git === "string") { g.引导[gi] = { title: git }; git = g.引导[gi]; }
        if (git && git.title === gt) { foundGuide = true; break; }
      }
      if (gt && !foundGuide) g.引导.push({ title: gt });
      resp.gdata = clone(g);
      return resp;
    }
    if (server === "Player" && action === "rename") { g.资料.名字 = String(data.name || ""); resp.gdata = clone(g); return resp; }
    if (server === "Player" && action === "setNewPlayerStatus") { g.资料.新手状态 = num(data.index, 1); resp.gdata = clone(g); return resp; }
    if (server === "Player" && action === "setIcon") { g.资料.头像 = num(data.icon, 9); return resp; }
    if (server === "Player" && action === "setIconFrame") { g.资料.头像框 = num(data.val); return resp; }
    if (server === "Player" && action === "setPanelRole") { g.资料.展示角色 = String(data.hero_id || ""); return resp; }

    // 全量业务分发：先执行本地状态机，再用原服真实响应模板补齐字段/业务码
    var impl = H[server + "." + action];
    if (impl) impl(data, resp);
    resp.gdata = clone(g);
    resp.task_list = clone(S.task_list);
    resp.branch_list = clone(S.branch_list);
    resp.activity_list = clone(S.activity_list);
    resp.friend_list = clone(S.friend_list);
    resp.red_point = clone(dictField("red_point", {}));
    resp.mail_list = clone(listField("mail", []));
    resp.friend_apply_list = clone(listField("friend_apply", []));
    resp.new_chat_list = [];
    resp.new_guild_chat = 0;
    // 无论是否命中本地状态机，都按原服真源补齐业务字段；
    // 状态机报错时，若真源给出相同语义的错误码/提示，以真源为准避免串台。
    applyExtra(resp, server, action);
    if (!impl) applySample(resp, server, action);
    else if (resp.code !== 0 && resp.msg === undefined) {
      var tErr = templateOf(server, action);
      if (tErr && tErr.code !== undefined && tErr.code !== 0 && tErr.msg) resp.msg = tErr.msg;
    }
    return resp;
  }

  // 统一补齐原服公共字段与业务提示，避免个别早返回的 handler 缺字段导致 UI 读取 undefined
  function handle(server, action, data) {
    normalizeHeroes(S.gdata);
    normalizeGuideArray(S.gdata);
    topUpCurrencies(S.gdata);
    ensureTestItems(S.gdata);
    ensureShopLists(S.gdata);
    ensureMazeState(S.gdata);
    var resp = handleInner(server, action, data);
    if (!resp || typeof resp !== "object") return resp;
    topUpCurrencies(S.gdata);
    ensureTestItems(S.gdata);
    if (resp.gdata) resp.gdata = clone(S.gdata);
    var t = templateOf(server, action);
    if (resp.code !== 0 && resp.msg === undefined && t && t.msg) resp.msg = t.msg;
    if (server === "Index" && action === "index") return resp;
    if (resp.gdata === undefined) resp.gdata = clone(S.gdata);
    if (resp.task_list === undefined) resp.task_list = clone(S.task_list);
    if (resp.branch_list === undefined) resp.branch_list = clone(S.branch_list);
    if (resp.activity_list === undefined) resp.activity_list = clone(S.activity_list);
    if (resp.friend_list === undefined) resp.friend_list = clone(S.friend_list);
    if (resp.red_point === undefined) resp.red_point = clone(dictField("red_point", {}));
    if (resp.mail_list === undefined) resp.mail_list = clone(listField("mail", []));
    if (resp.friend_apply_list === undefined) resp.friend_apply_list = clone(listField("friend_apply", []));
    if (resp.new_chat_list === undefined) resp.new_chat_list = [];
    if (resp.new_guild_chat === undefined) resp.new_guild_chat = 0;
    return resp;
  }

  // 原服协议：JSON 内非 ASCII 字符以 \uXXXX 转义，zlib.deflate 后再 Base64。
  // 客户端 socketDecode 用 Uint16Array 逐字节转码，再 decodeUnicode，因此必须转义。
  function escapeUnicode(txt) {
    return txt.replace(/[\u0080-\uffff]/g, function (ch) {
      return "\\u" + ("0000" + ch.charCodeAt(0).toString(16)).slice(-4);
    });
  }
  // Base64.encode 会把字符串按 UTF-8 再编码，不能直接用于二进制串；这里直接对字节编码
  var B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  function base64Bytes(bytes) {
    var out = "";
    for (var i = 0; i < bytes.length; i += 3) {
      var b0 = bytes[i], b1 = i + 1 < bytes.length ? bytes[i + 1] : 0, b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
      var triple = (b0 << 16) | (b1 << 8) | b2;
      out += B64.charAt(triple >>> 18) + B64.charAt((triple >>> 12) & 63)
        + (i + 1 < bytes.length ? B64.charAt((triple >>> 6) & 63) : "=")
        + (i + 2 < bytes.length ? B64.charAt(triple & 63) : "=");
    }
    return out;
  }
  function encodeResponse(obj) {
    var txt = escapeUnicode(JSON.stringify(obj));
    var deflated = window.pako.deflate(txt);
    return base64Bytes(deflated);
  }

  function OfflineSocket() {
    this.ws = { readyState: 1, send: function () {}, close: function () {} };
    this.host = "";
    this.key = "";
    this.delay = false;
    this.delay_ignore = [];
    this.close_status = false;
    this.is_debug = false;
    this.times = 0;
    this.delay_posted = [];
  }
  OfflineSocket._inst = null;
  OfflineSocket.inst = function () {
    if (!OfflineSocket._inst) OfflineSocket._inst = new OfflineSocket();
    return OfflineSocket._inst;
  };
  OfflineSocket.prototype.setSignKey = function (k) { this.key = k; };
  OfflineSocket.prototype.setDebug = function (d) { this.is_debug = d; };
  OfflineSocket.prototype.setEncrypt = function () {};
  OfflineSocket.prototype.setSslCer = function () {};
  OfflineSocket.prototype.openDelay = function (arr) { this.delay = true; this.delay_ignore = arr || []; };
  OfflineSocket.prototype.closeDelay = function () { this.delay = false; };
  OfflineSocket.prototype.onOpen = function (cb, target) { cc.director.on("wsConnect", cb, target); };
  OfflineSocket.prototype.onMessage = function (cb, target) { cc.director.on("wsMessage", cb, target); };
  OfflineSocket.prototype.offMessage = function (cb, target) { cc.director.off("wsMessage", cb, target); };
  OfflineSocket.prototype.onClose = function (cb) { cc.director.on("wsClose", cb); };
  OfflineSocket.prototype.close = function () { this.close_status = true; };
  OfflineSocket.prototype.connect = function (host) {
    this.host = host || "ws://127.0.0.1:10001";
    var self = this;
    setTimeout(function () {
      cc.director.emit("wsConnect");
      self.close_status = false;
    }, 0);
  };
  OfflineSocket.prototype.request = function (server, action, data) {
    if (server === undefined) server = "Index";
    if (action === undefined) action = "index";
    if (data === undefined) data = {};
    if (this.is_debug) console.log("[offline-server] req " + server + "." + action);
    var self = this;
    _pending++;
    setTimeout(function () {
      var resp, encoded;
      try {
        resp = handle(server, action, data);
        if (self.delay) self.delay_posted[server + "." + action] = false;
      } catch (e) {
        console.error("[offline-server] " + server + "." + action + " " + (e && e.stack ? e.stack : String(e)));
        resp = { code: -1, server: server, action: action, msg: String(e), st: now() };
      }
      // 无论成功或条件码，只要状态发生变化就立即落盘（不再只在 code===0 时保存）
      saveState();
      encoded = encodeResponse(resp);
      _pending--;
      cc.director.emit("wsMessage", encoded);
      // 客户端 wsMessage 监听同步覆盖 window.gdata，emit 后立即回写并落盘；
      // 再延迟一个 tick 兜底捕获 UIReward/FightWin 回调中产生的本地变更。
      _lastClientGdata = "";
      flushSave();
      setTimeout(flushSave, 30);
      // 招募令奖励头像依赖抽卡视频完成事件；部分环境 VideoPlayer 不回调 completed，
      // 兜底直接展示奖励列表，确保点击后必定出头像
      if (server === "Game" && action === "getUpHero") {
        setTimeout(function () {
          try {
            if (typeof xfx === "undefined" || !xfx.data || !xfx.data.diamondRewardList || !xfx.data.diamondRewardList.length) return;
            var rw = xfx.UI && xfx.UI.UIReward;
            var rwView = rw && rw.getView ? rw.getView() : null;
            if (rwView && rwView.visible) return;
            var vui = xfx.UI && xfx.UI["UI视频界面"];
            var vview = vui && vui.getView ? vui.getView() : null;
            if (vview && vview.visible) vui.close();
            var vp = cc.find && cc.find("Canvas/videoplayer");
            if (vp) vp.active = false;
            xfx.Main.showReward(xfx.data.diamondRewardList);
          } catch (e) { console.error("[offline-gacha] reward fallback " + e); }
        }, 3500);
      }
    }, 0);
  };
  OfflineSocket.prototype.send = function (msg, cb) { if (cb) cb(); };

  function install() {
    if (typeof xfx === "undefined" || typeof cc === "undefined") return false;
    xfx.GSocket = OfflineSocket;
    OfflineSocket._inst = new OfflineSocket();
    // 强制 beta 通道，启用客户端自带账号系统并跳过 TapTap SDK
    if (xfx.GSys) {
      xfx.GSys.getPF = function () { return "beta"; };
      xfx.GSys.getChannel = function () { return "beta"; };
      xfx.GSys.openUrl = function () {};
    }
    if (xfx.GChannel) xfx.GChannel.login = function (ok) { ok && ok(JSON.stringify({ cid: "offline_local" })); };
    // 屏蔽广告/支付等外部依赖
    if (xfx.GAd) {
      var noop = function () {};
      ["init", "setPlugin", "showBanner", "hideBanner", "showInterstitial", "hideInterstitial",
       "showNative", "hideNative", "load", "destroy", "jniRewardAdVerify", "jniRewardAdFail"].forEach(function (m) {
        xfx.GAd[m] = noop;
      });
      xfx.GAd.showReward = function (cb) { cb && cb(); };
      xfx.GAd.showRewardPosId = function (id, cb) { cb && cb(); };
    }
    if (xfx.GPay) { xfx.GPay.load = function () {}; xfx.GPay.pay = function () {}; }
    // 关闭热更新：热更新层会从远端 manifest 拉取版本文件，单机版直接使用包内资源
    if (xfx.init && !xfx.init.__offlineWrapped) {
      var origInit = xfx.init;
      var wrapped = function (comp, opts, extra, ad) {
        // 再次确保平台与通道覆盖生效（防止 xfx.GSys 在其后重建）
        if (xfx.GSys) {
          xfx.GSys.getPF = function () { return "beta"; };
          xfx.GSys.getChannel = function () { return "beta"; };
        }
        if (opts) opts.hotupdate = false;
        if (extra) extra.hotupdate = false;
        return origInit.call(xfx, comp, opts, extra, ad);
      };
      wrapped.__offlineWrapped = true;
      xfx.init = wrapped;
    }
    installLaitaAssets();
    console.log("[offline-server] installed, sysdata tables=" + (SYSDATA ? Object.keys(SYSDATA).length : 0)
      + ", getPF=" + (xfx.GSys && xfx.GSys.getPF ? xfx.GSys.getPF() : "missing")
      + ", getChannel=" + (xfx.GSys && xfx.GSys.getChannel ? xfx.GSys.getChannel() : "missing"));
    return true;
  }
  // 原版 1.2.723 中 15 号「莱塔」只有 data_角色 / data_物品_宝宝 配置与两条视频，
  // 缺少 FairyGUI「魔女资源」11 个图元、3 组 spine（人设/Q版/宝宝）以及 Hero15 战斗类。
  // 单机版按完整角色资源位清单补齐：图标 11 槽 + 立绘 spine + 客户端映射 + Hero15。
  var _laitaHooked = false;
  function installLaitaAssets() {
    if (_laitaHooked) return true;
    if (typeof fgui === "undefined" || !fgui.UIPackage || typeof cc === "undefined" || !cc.SpriteFrame) return false;
    _laitaHooked = true;
    var iconFrame = null, iconWaiters = [];
    var portraitTex = null, portraitWaiters = [];
    var injected = [];

    // Cocos 2.4 JSB 可用 cc.loader.load(path, cb) 读取 APK assets/resources 下的原生 PNG
    function loadTexture(path, cb) {
      var paths = [path, "assets/assets/" + path, path.replace(/^assets\//, "")];
      function tryLoad(i) {
        if (i >= paths.length) { cb(null); return; }
        try {
          cc.loader.load(paths[i], function (err, asset) {
            if (!err && asset) {
              try {
                var tex = asset;
                if (!(typeof cc.Texture2D === "function" && asset instanceof cc.Texture2D)) {
                  tex = new cc.Texture2D();
                  tex.initWithElement(asset);
                  tex.handleLoadedTexture();
                }
                cb(tex);
              } catch (e2) { cb(null); }
            } else tryLoad(i + 1);
          });
        } catch (e) { tryLoad(i + 1); }
      }
      tryLoad(0);
    }
    function ensureIconFrame(cb) {
      if (iconFrame) { cb(iconFrame); return; }
      iconWaiters.push(cb);
      if (iconWaiters.length > 1) return;
      loadTexture("assets/resources/laita_icon.png", function (tex) {
        if (tex) {
          iconFrame = new cc.SpriteFrame(tex);
          if (cc.Size) iconFrame._contentSize = new cc.Size(160, 200);
          for (var i = 0; i < injected.length; i++) injected[i].asset = iconFrame;
        }
        var list = iconWaiters.slice(); iconWaiters = [];
        for (var j = 0; j < list.length; j++) list[j](iconFrame);
      });
    }
    function ensurePortrait(cb) {
      if (portraitTex) { cb(portraitTex); return; }
      portraitWaiters.push(cb);
      if (portraitWaiters.length > 1) return;
      loadTexture("assets/resources/laita_portrait.png", function (tex) {
        portraitTex = tex;
        var list = portraitWaiters.slice(); portraitWaiters = [];
        for (var i = 0; i < list.length; i++) list[i](portraitTex);
      });
    }
    // 用单纹理 Region 附件构造最小可运行 sp.SkeletonData，让原版 loadSpine 流程无需改动即可显示立绘
    function makeLaitaSkeletonData(tex) {
      // Cocos 2.4 JSB 的 CCClass 直接 new 会触发 this.__initProps__ is not a function，
      // 用 Object.create 绕过构造器，仅初始化 SkeletonData 需要的字段
      // Cocos 2.4 JSB 的 CCClass 构造/ reset 会调用 native __initProps__，
      // Object.create 出来的实例没有该绑定；直接初始化 getRuntimeData 需要的纯 JS 字段。
      var sd = Object.create(sp.SkeletonData.prototype);
      sd._skeletonCache = null;
      sd._atlasCache = null;
      sd._uuid = "offline_laita_person";
      sd.name = "015jianduw_person";
      sd.scale = 1;
      var W = 600, H = 900;
      var json = {
        skeleton: { hash: "offline_laita", spine: "3.8.99", x: -W / 2, y: -H / 2, width: W, height: H, images: "./" },
        bones: [{ name: "root" }],
        slots: [{ name: "portrait", bone: "root", attachment: "laita" }],
        skins: { default: { portrait: { laita: { type: "region", x: 0, y: 0, width: W, height: H } } } },
        animations: {}
      };
      var anims = ["dujiaoshou_xiangqing", "015jianduw_quanlihui", "015jianduw_q", "待机", "走", "跑步"];
      for (var i = 0; i < anims.length; i++)
        json.animations[anims[i]] = { slots: { portrait: { attachment: [{ time: 0, name: "laita" }] } } };
      sd._skeletonJson = json;
      sd._atlasText = "laita.png\nsize: " + W + "x" + H + "\nformat: RGBA8888\nfilter: Linear,Linear\nrepeat: none\nlaita\n"
        + "  rotate: false\n  xy: 0, 0\n  size: " + W + ", " + H + "\n  orig: " + W + ", " + H + "\n  offset: 0, 0\n  index: -1\n";
      sd.textureNames = ["laita.png"];
      sd.textures = [tex];
      return sd;
    }
    function injectItem(pkg, name) {
      if (pkg._itemsByName[name]) return pkg._itemsByName[name];
      var id = "_lt" + injected.length;
      var it = Object.create(fgui.PackageItem.prototype);
      fgui.PackageItem.call(it);
      it.owner = pkg; it.id = id; it.name = name; it.file = "";
      it.type = fgui.PackageItemType.Image;
      it.objectType = fgui.ObjectType.Image;
      it.width = 160; it.height = 200;
      it.decoded = true;
      it.asset = iconFrame;
      pkg._itemsByName[name] = it;
      pkg._itemsById[id] = it;
      injected.push(it);
      ensureIconFrame(function (sf) { if (sf) it.asset = sf; });
      return it;
    }
    // 1) FairyGUI 11 个图元槽（1~14 号角色每人均有：魔女图标、外出中、宝宝头像框、碎片、排队框、必杀技、必杀技激活、奇遇按钮、相册、Q版人物、校园移动）
    var origGetItemURL = fgui.UIPackage.getItemURL;
    fgui.UIPackage.getItemURL = function (pkgName, itemName) {
      if (typeof itemName === "string" && itemName.indexOf("15莱塔箭毒蛙") === 0) {
        var pkg = fgui.UIPackage.getByName(pkgName);
        if (pkg) injectItem(pkg, itemName);
      }
      return origGetItemURL.call(this, pkgName, itemName);
    };
    ensureIconFrame(null); // 启动即预加载
    ensurePortrait(function () {});
    console.log("[offline-laita] 11 icon slots hook installed");
    // 2) cc.resources.load 拦截 3 组 spine（人设/Q版/宝宝），返回合成 SkeletonData
    var _spineHookDone = false;
    function installSpineHook() {
      if (_spineHookDone) return true;
      if (typeof cc.resources === "undefined" || !cc.resources.load
          || typeof sp === "undefined" || !sp.SkeletonData) return false;
      _spineHookDone = true;
      var origResLoad = cc.resources.load;
      var wrapped = function (path, type, cb) {
        // Cocos 2.4 支持 load(path, cb) 与 load(path, type, cb)；
        // sp.SkeletonData 本身是 CCClass 函数，不能仅凭 typeof 判定为回调
        var callback = typeof cb === "function" ? cb : (typeof type === "function" ? type : null);
        var expected = (typeof type === "function" && typeof cb === "function") ? type : null;
        if (typeof path === "string" && path.indexOf("015jianduw") >= 0
            && (!expected || expected === sp.SkeletonData)) {
          ensurePortrait(function (tex) {
            try {
              if (tex && callback) callback(null, makeLaitaSkeletonData(tex));
              else if (callback) callback(new Error("laita portrait not loaded"));
            } catch (e) {
              console.error("[offline-laita] portrait callback failed: " + (e && e.stack ? e.stack : String(e)));
            }
          });
          return;
        }
        return origResLoad.apply(this, arguments);
      };
      wrapped.__offlineLaita = true;
      cc.resources.load = wrapped;
      console.log("[offline-laita] portrait spine hook installed");
      return true;
    }
    setInterval(installSpineHook, 100);
    return true;
  }
  // 3) 客户端硬编码角色名映射与 Hero15 战斗类
  function installLaitaCharacterSlots() {
    if (typeof xfx === "undefined" || !xfx.Main) return false;
    var M = xfx.Main;
    if (!M.__offlineLaitaSlots) {
      M.__offlineLaitaSlots = true;
      function wrap(name, mapping) {
        var orig = M[name];
        M[name] = function (e) {
          if (e === "莱塔箭毒蛙") return mapping;
          return orig ? orig.call(this, e) : "";
        };
      }
      wrap("nameChange", "015jianduw_person");
      wrap("QNameChange", "015jianduw_q");
      wrap("actionNameChange", "015jianduw");
      wrap("newHero", "015jianduw_q");
      console.log("[offline-laita] nameChange/QNameChange/actionNameChange/newHero patched");
    }
    if (xfx.classStorage && xfx.classStorage.Hero14 && !xfx.classStorage.Hero15) {
      var Base = xfx.classStorage.Hero14;
      function Hero15(id) { Base.call(this, id); }
      Hero15.prototype = Object.create(Base.prototype);
      Hero15.prototype.constructor = Hero15;
      Hero15.prototype.skillAttack = function () {}; // 不借用 14 号菲儿专属必杀视频/配音
      xfx.addClassLoader("Hero15", Hero15);
      console.log("[offline-laita] Hero15 battle class registered");
    }
    return true;
  }
  function installSaveHooks() {
    if (typeof cc === "undefined" || !cc.game || cc.game.__offlineSaveHooked) return false;
    cc.game.__offlineSaveHooked = true;
    if (cc.game.on) {
      if (cc.game.EVENT_HIDE) cc.game.on(cc.game.EVENT_HIDE, flushSave);
      if (cc.game.EVENT_SHOW) cc.game.on(cc.game.EVENT_SHOW, flushSave);
    }
    if (typeof window !== "undefined" && window.addEventListener) {
      window.addEventListener("beforeunload", flushSave);
      window.addEventListener("pagehide", flushSave);
    }
    return true;
  }
  if (!install()) {
    var _t = setInterval(function () { if (install()) clearInterval(_t); }, 10);
  }
  setInterval(installLaitaCharacterSlots, 300);
  setInterval(installSaveHooks, 200);
  setInterval(flushSave, 250);
  // 跳过当前剧情后，若正处在战斗场景（checkbeginer 曾隐藏人物等待剧情推进），
  // 主动启动 beginFight，避免「无敌人、计时不走」卡死；胜利后即可正常结算发奖励。
  function resumeFightAfterSkip() {
    try {
      if (typeof xfx === "undefined" || !xfx.UI || !xfx.UI.UIFightMain) return;
      var fm = xfx.UI.UIFightMain, view = fm.getView && fm.getView();
      if (!view || !view.visible) return;
      var fighter = fm.fighter;
      if (!fighter || typeof fighter.beginFight !== "function" || fighter.gameEnd) return;
      if (!xfx.data || !xfx.data.fight || !xfx.data.fight.data) return;
      fighter.beginFight();
      console.log("[offline-server] beginFight after skip");
    } catch (e) { console.error("[offline-server] resume fight " + e); }
  }
  // 「跳过引导」收尾：保留原版 0.5s 黑屏过渡并清理残留对话/CG，但不再永久屏蔽 showGuide；
  // 只标记「当前正在播放的这一章」，其余章节剧情仍按原版 checkbeginer 逐章触发。
  var _skipWrappedEmit = null;
  function ensureSkipWrapper() {
    if (typeof cc === "undefined" || !cc.director || typeof cc.director.emit !== "function") return false;
    // 仅在跳过后的 1.2s 内阻断当前章节的异步重入；之后放行，后续关卡剧情照常播放
    if (typeof xfx !== "undefined" && xfx.Main && !xfx.Main.__offlineShowGuideWrapped) {
      xfx.Main.__offlineShowGuideWrapped = true;
      var origShowGuide = xfx.Main.showGuide;
      if (typeof origShowGuide === "function") {
        xfx.Main.showGuide = function () {
          var skipAt = xfx.Main.__offlineSkipAt || 0;
          if (skipAt && Date.now() - skipAt < 1200) return;
          return origShowGuide.apply(this, arguments);
        };
      }
    }
    if (_skipWrappedEmit && cc.director.emit === _skipWrappedEmit) return true;
    var origEmit = cc.director.emit;
    var wrappedEmit = function (event) {
      var ret = origEmit.apply(this, arguments);
      if (event === "结束战斗" || event === "下一章节新手" || event === "MSG_EVENT.MSG_引导结束") flushSave();
      if (event === "跳过引导") {
        try {
          if (typeof xfx !== "undefined" && xfx.Main) xfx.Main.__offlineSkipAt = Date.now();
          var curTitle = (typeof xfx !== "undefined" && xfx.GNewPlayerGuide && xfx.GNewPlayerGuide.step)
            || (typeof xfx !== "undefined" && xfx.Main && xfx.Main.showTitle) || "";
          if (curTitle) markGuideTitle(S.gdata, curTitle);
          // 先走原版监听（黑屏淡出 + skipGuild 状态机 + 正常收尾事件）
          if (typeof xfx !== "undefined") {
            if (xfx.GNewPlayerGuide) {
              xfx.GNewPlayerGuide.isEnd = true;
              xfx.GNewPlayerGuide.dialogCB = function () {};
              if (xfx.GNewPlayerGuide.hide) xfx.GNewPlayerGuide.hide();
            }
            if (xfx.Main) {
              xfx.Main.beginering = false;
              xfx.Main.skipGuild = false;
            }
            // 黑屏 0.5s 过渡后做一次兜底清理，确保不残留对话气泡、CG 或黑屏遮罩
            setTimeout(function () {
              try {
                if (typeof xfx === "undefined" || !xfx.Main) return;
                var M = xfx.Main;
                if (M._talkui) {
                  if (M._talkui.clearTimer) M._talkui.clearTimer();
                  if (M._talkui.close) M._talkui.close();
                  M._talkui = null;
                }
                var uiNames = ["UITalk", "UIBeginerImage", "UISchoolScene", "UIKindergartenMain"];
                for (var ui = 0; ui < uiNames.length; ui++) {
                  var v = xfx.UI && xfx.UI[uiNames[ui]];
                  if (v && v.close) v.close();
                }
                if (M._blackhide) {
                  if (M._blackhide.getController) M._blackhide.getController("新手黑屏").selectedIndex = 0;
                  if (M._blackhide.getView()) { M._blackhide.getView().visible = false; M._blackhide.getView().sortingOrder = 0; }
                }
                if (M._beginerHide) {
                  if (M._beginerHide.getController) M._beginerHide.getController("新手黑屏").selectedIndex = 0;
                  if (M._beginerHide.getView()) M._beginerHide.getView().visible = false;
                }
                if (M._headui && M._headui.getView()) M._headui.getView().visible = true;
                if (M.getView && M.getView().getController) M.getView().getController("c1").selectedIndex = 0;
                // 原版「跳过引导」的异步监听可能把 beginering 重新置 true；
                // 必须在启动兜底战斗前锁定为 false，否则胜利时 CFightWithRound.showWin
                // 会走 GNewPlayerGuide.next() 分支而不发 Gate.win 结算。
                M.beginering = false;
                M.skipGuild = false;
                S.gdata.资料.新手状态 = 7;
                resumeFightAfterSkip();
                flushSave();
                console.log("[offline-server] skip guide settled, marked=" + curTitle);
              } catch (e2) { console.error("[offline-server] skip settle " + e2); }
            }, 600);
          }
          S.gdata.资料.新手状态 = 7;
          flushSave();
          console.log("[offline-server] skip guide cleanly, marked=" + curTitle);
          return ret;
        } catch (e) { console.error("[offline-server] skip guide " + e); return ret; }
      }
      return ret;
    };
    wrappedEmit.__offlineSkipWrapped = true;
    _skipWrappedEmit = wrappedEmit;
    cc.director.emit = wrappedEmit;
    return true;
  }
  setInterval(ensureSkipWrapper, 200);
  // 运行时诊断：仅在引导阶段状态变化时输出，主场景静默
  var _lastDiag = "";
  setInterval(function () {
    if (typeof xfx === "undefined" || !xfx.Main || !xfx.GNewPlayerGuide) return;
    if (!xfx.Main.beginering && num(S.gdata.资料.新手状态) >= 7) return;
    var gp = xfx.GNewPlayerGuide;
    var cur = gp.flow && gp.flow[gp.index];
    var bh = xfx.Main._blackhide;
    var bhCtrl = bh && bh.getController ? bh.getController("新手黑屏") : null;
    var line = "status=" + S.gdata.资料.新手状态
      + " name=" + S.gdata.资料.名字
      + " stage=" + gp.step + "/" + gp.index
      + " type=" + (cur ? cur.type : "none")
      + " curData=" + (cur && cur.data ? JSON.stringify(cur.data).slice(0, 120) : "")
      + " isEnd=" + gp.isEnd
      + " beginering=" + xfx.Main.beginering
      + " skipGuild=" + xfx.Main.skipGuild
      + " blackhide=" + (bh ? bh.getView().visible : "none")
      + "/" + (bhCtrl ? bhCtrl.selectedIndex : "none");
    if (line !== _lastDiag) { _lastDiag = line; console.log("[offline-diag] " + line); }
  }, 5000);
  window.OFFLINE_GAME_SERVER = { socket: OfflineSocket, handle: handle, state: S, save: saveState, sync: syncFromClientAndSave };
})();
