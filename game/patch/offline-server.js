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
  var SAVE_KEY = "mfkwg_offline_save_v1";

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function now() { return Math.floor(Date.now() / 1000); }
  function rand(n) { return Math.floor(Math.random() * n); }
  function num(v, d) { var n = parseInt(v, 10); return isNaN(n) ? (d || 0) : n; }

  function loadState() {
    try {
      var raw = (typeof cc !== "undefined" && cc.sys && cc.sys.localStorage) ? cc.sys.localStorage.getItem(SAVE_KEY) : null;
      if (raw) {
        var s = JSON.parse(raw);
        if (s && s.gdata && s.gdata.资料) return s;
      }
    } catch (e) {}
    return {
      gdata: clone(INITIAL.gdata),
      task_list: clone(INITIAL.task_list),
      branch_list: clone(INITIAL.branch_list),
      friend_list: clone(INITIAL.friend_list),
      activity_list: clone(INITIAL.activity_list),
      account: { id: 1, account: "offline", last_login_serverid: 1, platform: "beta", idcard: "11010119900101001X", name: "院长大人" }
    };
  }

  var S = loadState();
  function saveState() {
    try {
      if (typeof cc !== "undefined" && cc.sys && cc.sys.localStorage)
        cc.sys.localStorage.setItem(SAVE_KEY, JSON.stringify(S));
    } catch (e) {}
  }

  function findTable(name) { return (SYSDATA && SYSDATA[name]) || []; }
  function bagItem(id) {
    var g = S.gdata;
    for (var i = 0; i < g.背包.length; i++)
      if (String(g.背包[i].id) === String(id)) return g.背包[i];
    return null;
  }
  function addBag(id, count, type, name) {
    var it = bagItem(id);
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
  function addExp(amount) {
    var p = S.gdata.资料;
    p.经验 = num(p.经验) + amount;
    var lv = num(p.等级, 1);
    var tbl = findTable("data_账号_等级");
    while (lv < tbl.length && num(p.经验) >= num(tbl[lv - 1] && tbl[lv - 1].升级经验, 1000000)) {
      p.经验 -= num(tbl[lv - 1].升级经验, 1000000);
      lv++;
    }
    p.等级 = lv;
  }
  function addRewardString(str) {
    if (!str) return;
    var parts = String(str).split("|");
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i].split(",");
      if (p.length < 3) continue;
      var kind = p[0], id = p[1], cnt = num(p[2]);
      if (kind === "金币") addBag(3, cnt, "货币", "金币");
      else if (kind === "货币") addBag(id, cnt, "货币", id === "3" ? "金币" : (id === "4" ? "虹石" : "货币" + id));
      else if (kind === "经验") addExp(cnt);
      else if (kind === "道具" || kind === "物品" || kind === "材料" || kind === "消耗品" || kind === "角色" || kind === "装备") addBag(id, cnt, kind);
    }
  }

  // 核心玩法：抽卡
  function gacha(times, currency) {
    var pool = findTable("data_抽卡");
    var rewards = [];
    var heroes = findTable("data_角色");
    var cost = currency === "diamond" ? 180 : 100;
    var bag = bagItem(currency === "diamond" ? "4" : "3");
    if (!bag) { addBag(currency === "diamond" ? "4" : "3", 0, "货币", currency === "diamond" ? "虹石" : "金币"); bag = bagItem(currency === "diamond" ? "4" : "3"); }
    var n = Math.max(1, Math.min(10, num(times, 1)));
    for (var k = 0; k < n; k++) {
      var e = pool.length ? pool[rand(pool.length)] : null;
      var hero = heroes.length ? heroes[rand(heroes.length)] : null;
      var hid = hero ? hero.id : (k + 1);
      if (S.gdata.已拥有英雄.indexOf(String(hid)) < 0) S.gdata.已拥有英雄.push(String(hid));
      var exists = false;
      for (var h = 0; h < S.gdata.英雄.length; h++) if (String(S.gdata.英雄[h].id) === String(hid)) { exists = true; break; }
      if (!exists) S.gdata.英雄.push({ id: String(hid), 等级: 1, 星级: 1, 经验: 0, 技能等级: {}, 装备: {} });
      rewards.push({ 类型: "英雄", id: String(hid), 名称: hero ? hero.名称 : ("魔法使" + hid), 数量: 1 });
      if (e && e.奖励) addRewardString(e.奖励);
    }
    if (bag) bag.数量 = Math.max(0, num(bag.数量) - cost * n);
    return { 奖励: rewards, 抽卡结果: rewards, 扣减: [{ id: currency === "diamond" ? "4" : "3", 数量: cost * n }] };
  }

  function handle(server, action, data) {
    data = data || {};
    var resp = { code: 0, server: server, action: action, st: now(), 奖励: [], 扣减: [] };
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
    if (server === "Game" && action === "addCount") {
      var ckey = String(data.key || "");
      if (ckey) {
        var c = g.统计[ckey] || { 总计: 0, 月: 0, 周: 0, 日: 0 };
        c.总计 = num(c.总计) + 1; c.月 = num(c.月) + 1; c.周 = num(c.周) + 1; c.日 = num(c.日) + 1;
        g.统计[ckey] = c;
      }
      resp.gdata = clone(g);
      return resp;
    }
    if (server === "Game" && action === "storyReward") {
      // 剧情奖励回调必须返回非空奖励数组，否则客户端 UIReward 不弹出，引导会停在 storyReward 节点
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
      if (!pi.公会名称) pi.公会名称 = "魔法学院";
      if (!pi.竞技场积分) pi.竞技场积分 = 0;
      if (!pi.自我介绍) pi.自我介绍 = "离线单机院长";
      resp.data = { 资料: pi, 队伍: clone(g.队伍 || []) };
      return resp;
    }
    if (server === "Gate" && (action === "win" || action === "battleResult" || action === "fightResult")) {
      var stage = findTable("data_关卡");
      var sid = num(data.stage_id || data.id || data.level, 1);
      var st = stage.length ? stage[Math.min(sid - 1, stage.length - 1)] : null;
      if (st && st.奖励) { addRewardString(st.奖励); resp.奖励.push(st.奖励); }
      addExp(20);
      g.资料.普通关卡ID = Math.max(num(g.资料.普通关卡ID, 1), sid + 1);
      return resp;
    }
    if (server === "Activity" && action === "Sign") {
      var day = num(g.资料.签到天数) + 1;
      var signTbl = findTable("data_账号_签到");
      var row = null;
      for (var si = 0; si < signTbl.length; si++)
        if (String(signTbl[si].类型) === "普通" && num(signTbl[si].天数) === day) { row = signTbl[si]; break; }
      var list = [];
      if (row && row.获得奖励) {
        var rp = String(row.获得奖励).split(",");
        if (rp.length >= 3) {
          var rk = rp[0], rid = rp[1], rcnt = num(rp[2]);
          addBag(rid, rcnt, rk, rk === "货币" ? (rid === "3" ? "金币" : (rid === "4" ? "虹石" : "货币")) : ("奖励" + rid));
          list.push({ 类型: rk, id: rid, 名称: rk === "货币" ? (rid === "3" ? "金币" : "虹石") : ("奖励" + rid), 数量: rcnt });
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
    if (server === "Task" && action === "getRewardTaskList") {
      resp.任务_悬赏 = [];
      resp.注册天数 = 1;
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
    if (server === "Player" && action === "finishGuide") { g.引导.push(String(data.guide || "")); return resp; }
    if (server === "Player" && action === "rename") { g.资料.名字 = String(data.name || ""); resp.gdata = clone(g); return resp; }
    if (server === "Player" && action === "setNewPlayerStatus") { g.资料.新手状态 = num(data.index, 1); resp.gdata = clone(g); return resp; }
    if (server === "Player" && action === "setIcon") { g.资料.头像 = num(data.icon, 9); return resp; }
    if (server === "Player" && action === "setIconFrame") { g.资料.头像框 = num(data.val); return resp; }
    if (server === "Player" && action === "setPanelRole") { g.资料.展示角色 = String(data.hero_id || ""); return resp; }

    // 通用默认：返回最新状态与空列表，确保 UI 不卡死
    resp.gdata = clone(g);
    resp.red_point = {};
    resp.mail_list = [];
    resp.friend_apply_list = [];
    resp.new_chat_list = [];
    resp.new_guild_chat = 0;
    if (/list|List|get/.test(action)) {
      resp.list = [];
      resp.info = {};
      resp.data = [];
    }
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
    setTimeout(function () {
      var encoded;
      try {
        var resp = handle(server, action, data);
        if (resp.code === 0) saveState();
        encoded = encodeResponse(resp);
        if (self.delay) self.delay_posted[server + "." + action] = false;
      } catch (e) {
        console.error("[offline-server] " + server + "." + action + " " + (e && e.stack ? e.stack : String(e)));
        encoded = encodeResponse({ code: -1, server: server, action: action, msg: String(e), st: now() });
      }
      cc.director.emit("wsMessage", encoded);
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
    console.log("[offline-server] installed, sysdata tables=" + (SYSDATA ? Object.keys(SYSDATA).length : 0)
      + ", getPF=" + (xfx.GSys && xfx.GSys.getPF ? xfx.GSys.getPF() : "missing")
      + ", getChannel=" + (xfx.GSys && xfx.GSys.getChannel ? xfx.GSys.getChannel() : "missing"));
    return true;
  }
  if (!install()) {
    var _t = setInterval(function () { if (install()) clearInterval(_t); }, 10);
  }
  // 「跳过引导」在战斗教学节点会残留黑屏遮罩，单机版直接干净收尾并标记新手完成
  var _skipWrappedEmit = null;
  function ensureSkipWrapper() {
    if (typeof cc === "undefined" || !cc.director || typeof cc.director.emit !== "function") return false;
    if (_skipWrappedEmit && cc.director.emit === _skipWrappedEmit) return true;
    var origEmit = cc.director.emit;
    var wrappedEmit = function (event) {
      if (event === "跳过引导") {
        try {
          if (xfx.GNewPlayerGuide) xfx.GNewPlayerGuide.end();
          if (xfx.Main) {
            xfx.Main.beginering = false;
            xfx.Main.skipGuild = false;
            if (xfx.Main._talkui) {
              if (xfx.Main._talkui.clearTimer) xfx.Main._talkui.clearTimer();
              if (xfx.Main._talkui.close) xfx.Main._talkui.close();
              xfx.Main._talkui = null;
            }
            if (xfx.Main._blackhide) {
              var bh = xfx.Main._blackhide;
              if (bh.getController) bh.getController("新手黑屏").selectedIndex = 0;
              if (bh.getView()) { bh.getView().visible = false; bh.getView().sortingOrder = 0; }
            }
            if (xfx.Main._headui && xfx.Main._headui.getView()) xfx.Main._headui.getView().visible = true;
            if (xfx.Main.getView && xfx.Main.getView().getController) xfx.Main.getView().getController("c1").selectedIndex = 0;
          }
          S.gdata.资料.新手状态 = 7;
          saveState();
          console.log("[offline-server] skip guide cleanly");
        } catch (e) { console.error("[offline-server] skip guide " + e); }
        return;
      }
      return origEmit.apply(this, arguments);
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
  window.OFFLINE_GAME_SERVER = { socket: OfflineSocket, handle: handle, state: S };
})();
