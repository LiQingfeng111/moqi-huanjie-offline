window.xfx = {};

window.xfx.op = {};

window.xfxsdk = window.xfx;

var __assign = this && this.__assign || function() {
return (__assign = Object.assign || function(e) {
for (var t, i = 1, n = arguments.length; i < n; i++) {
t = arguments[i];
for (var o in t) Object.prototype.hasOwnProperty.call(t, o) && (e[o] = t[o]);
}
return e;
}).apply(this, arguments);
};

window.__extends = this && this.__extends || function() {
var e = function(t, i) {
return (e = Object.setPrototypeOf || {
__proto__: []
} instanceof Array && function(e, t) {
e.__proto__ = t;
} || function(e, t) {
for (var i in t) t.hasOwnProperty(i) && (e[i] = t[i]);
})(t, i);
};
return function(t, i) {
e(t, i);
function n() {
this.constructor = t;
}
t.prototype = null === i ? Object.create(i) : (n.prototype = i.prototype, new n());
};
}();

var __awaiter = this && this.__awaiter || function(e, t, i, n) {
return new (i || (i = Promise))(function(o, a) {
function s(e) {
try {
r(n.next(e));
} catch (e) {
a(e);
}
}
function c(e) {
try {
r(n.throw(e));
} catch (e) {
a(e);
}
}
function r(e) {
e.done ? o(e.value) : (t = e.value, t instanceof i ? t : new i(function(e) {
e(t);
})).then(s, c);
var t;
}
r((n = n.apply(e, t || [])).next());
});
}, __generator = this && this.__generator || function(e, t) {
var i, n, o, a, s = {
label: 0,
sent: function() {
if (1 & o[0]) throw o[1];
return o[1];
},
trys: [],
ops: []
};
return a = {
next: c(0),
throw: c(1),
return: c(2)
}, "function" == typeof Symbol && (a[Symbol.iterator] = function() {
return this;
}), a;
function c(e) {
return function(t) {
return r([ e, t ]);
};
}
function r(a) {
if (i) throw new TypeError("Generator is already executing.");
for (;s; ) try {
if (i = 1, n && (o = 2 & a[0] ? n.return : a[0] ? n.throw || ((o = n.return) && o.call(n), 
0) : n.next) && !(o = o.call(n, a[1])).done) return o;
(n = 0, o) && (a = [ 2 & a[0], o.value ]);
switch (a[0]) {
case 0:
case 1:
o = a;
break;

case 4:
s.label++;
return {
value: a[1],
done: !1
};

case 5:
s.label++;
n = a[1];
a = [ 0 ];
continue;

case 7:
a = s.ops.pop();
s.trys.pop();
continue;

default:
if (!(o = s.trys, o = o.length > 0 && o[o.length - 1]) && (6 === a[0] || 2 === a[0])) {
s = 0;
continue;
}
if (3 === a[0] && (!o || a[1] > o[0] && a[1] < o[3])) {
s.label = a[1];
break;
}
if (6 === a[0] && s.label < o[1]) {
s.label = o[1];
o = a;
break;
}
if (o && s.label < o[2]) {
s.label = o[2];
s.ops.push(a);
break;
}
o[2] && s.ops.pop();
s.trys.pop();
continue;
}
a = t.call(e, s);
} catch (e) {
a = [ 6, e ];
n = 0;
} finally {
i = o = 0;
}
if (5 & a[0]) throw a[1];
return {
value: a[0] ? a[1] : void 0,
done: !0
};
}
};

(function(e) {
var t = function() {
function t() {}
t.login = function(i) {
this.node = i;
this.gamedata = e.GStorage.get("xfxsdk_gamedata");
if (0 == this.gamedata) {
this.gamedata = {};
this.gamedata.login_date = e.GDateTime.formatDate(new Date(), "yyyy-MM-dd");
this.gamedata.login_day = 1;
e.GKv.resetToday();
} else if (this.gamedata.login_date != e.GDateTime.formatDate(new Date(), "yyyy-MM-dd")) {
this.gamedata.login_day++;
e.GKv.resetToday();
}
this.gamedata.login_date = e.GDateTime.formatDate(new Date(), "yyyy-MM-dd");
e.GStorage.set("xfxsdk_gamedata", this.gamedata);
t.initSignSystem();
cc.log("gamedata", this.gamedata);
};
t.getLoginDay = function() {
return this.gamedata.login_day;
};
t.openPhysical = function(t, i, n, o) {
if (null == this.gamedata.nowPhy) {
this.gamedata.nowPhy = t;
this.gamedata.maxPhy = t;
this.gamedata.phyStartTime = 0;
}
cc.log("gamedata", this.gamedata);
this.gamedata.restorePhySec = i;
if (this.gamedata.phyStartTime > 0) {
var a = parseInt((e.GDateTime.localTime() - this.gamedata.phyStartTime) / this.gamedata.restorePhySec);
if (this.gamedata.nowPhy < this.gamedata.maxPhy) {
this.gamedata.nowPhy += a;
this.gamedata.nowPhy >= this.gamedata.maxPhy && (this.gamedata.nowPhy = this.gamedata.maxPhy);
}
this.gamedata.phyStartTime += a * this.gamedata.restorePhySec;
}
e.GStorage.set("xfxsdk_gamedata", this.gamedata);
this.phyTimerCB = n;
this.phyFullCB = o;
this.refreshPhyTimer();
};
t.getPhysical = function() {
return this.gamedata.nowPhy;
};
t.incPhysical = function(t, i) {
void 0 === i && (i = !1);
this.gamedata.nowPhy += t;
!i && this.gamedata.nowPhy > this.gamedata.maxPhy && (this.gamedata.nowPhy = this.gamedata.maxPhy);
e.GStorage.set("xfxsdk_gamedata", this.gamedata);
this.refreshPhyTimer();
};
t.usePhysical = function(t) {
var i = this;
return new Promise(function(n, o) {
if (i.gamedata.nowPhy - t < 0) o(); else {
i.gamedata.nowPhy >= i.gamedata.maxPhy && (i.gamedata.phyStartTime = e.GDateTime.localTime());
i.gamedata.nowPhy -= t;
e.GStorage.set("xfxsdk_gamedata", i.gamedata);
i.refreshPhyTimer();
n(!0);
}
});
};
t.refreshPhyTimer = function() {
var t = this;
if (!(this.gamedata.nowPhy >= this.gamedata.maxPhy)) {
var i = this.gamedata.restorePhySec - (e.GDateTime.localTime() - this.gamedata.phyStartTime);
if (null != this.phyTimer) {
this.phyTimer.stop();
this.phyTimer = null;
}
if (!(i < 0)) {
this.phyTimer = new e.GTimer();
this.phyTimer.startSec(this.node, i, function(e) {
t.phyTimerCB && t.phyTimerCB(e);
if (t.gamedata.nowPhy >= t.gamedata.maxPhy) {
t.phyTimer.stop();
t.phyTimer = null;
t.phyFullCB && t.phyFullCB();
}
}, function() {
t.gamedata.nowPhy++;
t.gamedata.phyStartTime = e.GDateTime.localTime();
t.phyFullCB && t.phyFullCB();
t.refreshPhyTimer();
});
}
}
};
t.createAdPos = function(t, i, n, o, a, s, c, r, l) {
for (var d = {
"位置": t,
"最大次数": i,
"当前次数": n,
"增长数值": o,
"时间间隔": s,
"限制时间": 0,
"最大数值": a,
"当前数值": 0,
"起始数值": n
}, u = function(t) {
if (0 == t.限制时间 || t.限制时间 < e.GDateTime.localTime() && t.最大次数 - t.当前次数 > 0) {
cc.log("正常回调");
c && c(t);
} else if (t.限制时间 >= e.GDateTime.localTime() && t.最大次数 - t.当前次数 > 0) {
cc.log("冷却回调");
r && r(t);
} else if (t.最大次数 - t.当前次数 == 0) {
cc.log("没有次数回调");
l && l(t);
}
}, h = 0; h < this.adPos.length; h++) if (this.adPos[h].位置 == t) {
this.adPos[h].限制时间 = e.GKv.getKv("广告" + t + "时间").count;
this.adPos[h].当前次数 = e.GKv.getKv("广告" + t + "次数").today;
this.adPos[h].当前数值 = n + e.GKv.getKv("广告" + t + "次数").count * this.adPos[h].增长数值;
u(this.adPos[h]);
return;
}
this.adPos.push(d);
!e.GKv.has("广告" + t + "次数") && e.GKv.setKv("广告" + t + "次数", 0);
!e.GKv.has("广告" + t + "时间") && e.GKv.setKv("广告" + t + "时间", 0);
u(this.getAdPos(t));
};
t.checkAdPos = function(t) {
return new Promise(function(i, n) {
var o = e.GGamer.getAdPos(t);
null != o ? o.当前次数 + 1 > o.最大次数 ? n("广告位置【" + t + "】次数已达上限") : o.限制时间 > e.GDateTime.localTime() ? n("广告位置【" + t + "】冷却时间进行中") : o && i(!0) : n("找不到【" + t + "】广告位置");
});
};
t.rewardAdPos = function(t) {
var i = this;
return new Promise(function(n, o) {
var a = i.adPos.find(function(e) {
return e.位置 == t;
});
if (null != a) {
e.GKv.addKv("广告" + t + "数值", a.增长数值);
e.GKv.addKv("广告" + t + "次数");
e.GKv.getKv("广告" + t + "数值").count >= a.最大数值 && e.GKv.setKv("广告" + t + "次数", a.最大数值);
e.GKv.setKv("广告" + t + "时间", e.GDateTime.localTime() + a.时间间隔);
n(!0);
} else o("找不到【" + t + "】广告位置");
});
};
t.getAdPos = function(t) {
var i = this.adPos.find(function(e) {
return e.位置 == t;
});
i.限制时间 = e.GKv.getKv("广告" + t + "时间").count;
i.当前次数 = e.GKv.getKv("广告" + t + "次数").today;
i.当前数值 = i.起始数值 + e.GKv.getKv("广告" + t + "次数").count * i.增长数值;
return i;
};
t.setSignRewards = function(t) {
if (!t || !Array.isArray(t)) {
e.GLog.error("签到奖励配置必须是数组类型");
return !1;
}
if (7 !== t.length) {
e.GLog.error("签到奖励配置必须包含7个元素，对应7天签到");
return !1;
}
for (var i = 0; i < t.length; i++) {
var n = t[i], o = i + 1;
if ("number" != typeof n.day || n.day !== o) {
e.GLog.error("第" + o + "天配置错误：day字段必须为数字" + o);
return !1;
}
if ("number" != typeof n.reward || n.reward <= 0) {
e.GLog.error("第" + o + "天配置错误：reward字段必须为正数");
return !1;
}
if ("string" != typeof n.name || "" === n.name.trim()) {
e.GLog.error("第" + o + "天配置错误：name字段必须为非空字符串");
return !1;
}
if ("number" != typeof n.count || n.count <= 0) {
e.GLog.error("第" + o + "天配置错误：count字段必须为正数");
return !1;
}
if (void 0 !== n.icon && "string" != typeof n.icon) {
e.GLog.error("第" + o + "天配置错误：icon字段必须为字符串类型");
return !1;
}
if (void 0 !== n.description && "string" != typeof n.description) {
e.GLog.error("第" + o + "天配置错误：description字段必须为字符串类型");
return !1;
}
}
e.GData.set("签到奖励配置", t);
e.GLog.log("签到奖励配置设置成功");
return !0;
};
t.getSignRewards = function() {
var t = e.GData.get("签到奖励配置");
if (!t || 7 !== t.length) {
t = [ {
day: 1,
reward: 100,
name: "金币",
count: 100
}, {
day: 2,
reward: 200,
name: "金币",
count: 200
}, {
day: 3,
reward: 300,
name: "金币",
count: 300
}, {
day: 4,
reward: 500,
name: "金币",
count: 500
}, {
day: 5,
reward: 800,
name: "金币",
count: 800
}, {
day: 6,
reward: 1e3,
name: "金币",
count: 1e3
}, {
day: 7,
reward: 1500,
name: "金币",
count: 1500
} ];
e.GData.set("签到奖励配置", t);
}
return t;
};
t.initSignSystem = function() {
e.GData.has("签到周期起始天数") || e.GData.set("签到周期起始天数", this.gamedata.login_day);
var t = e.GData.get("签到周期起始天数");
this.gamedata.login_day - t >= 7 && this.resetSignCycle();
e.GData.has("已签到天数列表") || e.GData.set("已签到天数列表", []);
e.GData.has("已视频双倍天数列表") || e.GData.set("已视频双倍天数列表", []);
};
t.resetSignCycle = function() {
e.GData.set("签到周期起始天数", this.gamedata.login_day);
e.GData.set("已签到天数列表", []);
e.GData.set("已视频双倍天数列表", []);
};
t.getSignStatus = function() {
for (var t = [], i = e.GData.get("签到周期起始天数") || this.gamedata.login_day, n = e.GData.get("已签到天数列表") || [], o = e.GData.get("已视频双倍天数列表") || [], a = 0; a < 7; a++) {
var s = i + a;
o.includes(s) ? t.push(2) : n.includes(s) ? t.push(1) : t.push(0);
}
return t;
};
t.getFullSignStatus = function() {
for (var t = [], i = e.GData.get("签到周期起始天数") || this.gamedata.login_day, n = e.GData.get("已签到天数列表") || [], o = e.GData.get("已视频双倍天数列表") || [], a = this.getSignRewards(), s = 0; s < 7; s++) {
var c = i + s, r = 0;
o.includes(c) ? r = 2 : n.includes(c) && (r = 1);
t.push({
day: s + 1,
reward: a[s],
status: r
});
}
return t;
};
t.getCurrentSignDay = function() {
var t = e.GData.get("签到周期起始天数") || this.gamedata.login_day, i = this.gamedata.login_day - t;
return Math.min(i + 1, 7);
};
t.canSignToday = function() {
if (this.getCurrentSignDay() > 7) return !1;
var t = e.GData.get("已签到天数列表") || [], i = this.gamedata.login_day;
return !t.includes(i);
};
t.doSign = function() {
var t = this;
return new Promise(function(i, n) {
if (t.canSignToday()) {
var o = t.getCurrentSignDay(), a = t.getSignRewards()[o - 1], s = t.gamedata.login_day, c = e.GData.get("已签到天数列表") || [];
c.push(s);
e.GData.set("已签到天数列表", c);
i({
day: o,
reward: a,
canVideoDouble: !0
});
} else n("今天已经签到过了或签到周期已结束");
});
};
t.canVideoDoubleToday = function() {
if (this.getCurrentSignDay() > 7) return !1;
var t = e.GData.get("已签到天数列表") || [], i = e.GData.get("已视频双倍天数列表") || [], n = this.gamedata.login_day;
return t.includes(n) && !i.includes(n);
};
t.doVideoDouble = function() {
var t = this;
return new Promise(function(i, n) {
if (t.canVideoDoubleToday()) {
var o = t.getCurrentSignDay(), a = t.getSignRewards()[o - 1], s = __assign({}, a), c = t.gamedata.login_day, r = e.GData.get("已视频双倍天数列表") || [];
r.push(c);
e.GData.set("已视频双倍天数列表", r);
i({
day: o,
reward: s,
totalReward: s
});
} else n("今天无法进行视频双倍领取");
});
};
t.getTodaySignInfo = function() {
var t = this.getCurrentSignDay();
if (t > 7) return {
day: 0,
reward: null,
signed: !1,
videoDoubled: !1
};
var i = e.GData.get("已签到天数列表") || [], n = e.GData.get("已视频双倍天数列表") || [], o = this.gamedata.login_day;
return {
day: t,
reward: this.getSignRewards()[t - 1],
signed: i.includes(o),
videoDoubled: n.includes(o)
};
};
t.node = null;
t.gamedata = {};
t.phyTimer = null;
t.adPos = [];
return t;
}();
e.GGamer = t;
})(xfx || (xfx = {}));

(function(e) {
e.node = null;
e.sysdata = {};
e.data = {};
e.UI = [];
e.classStorage = {};
e.appid = {};
e.event = new cc.EventTarget();
e.setAppid = function(e) {
this.appid = e;
};
e.addView = function(t, i, n) {
void 0 === n && (n = {});
var o = t.addComponent(i);
e.UI && e.UI.forEach(function(e, t, n) {
e == i && n.splice(t, 1);
});
e.UI[i] = o;
o.init(n);
return o;
};
e.showView = function(t, i) {
void 0 === i && (i = {});
var n = cc.find("Canvas").addComponent(t);
e.UI && e.UI.forEach(function(e, i, n) {
e == t && n.splice(i, 1);
});
e.UI[t] = n;
n.init(i);
return n.show();
};
e.showPopupView = function(t, i) {
void 0 === i && (i = {});
var n = cc.find("Canvas").addComponent(t);
e.UI && e.UI.forEach(function(e, i, n) {
e == t && n.splice(i, 1);
});
e.UI[t] = n;
n.init(i);
return n.showPopup();
};
e.getGameData = function() {
return e.GStorage.get("xfxsdk_gamedata");
};
e.initNativeAd = function() {
cc.loader.loadRes("prefab/xfxsdk/native_bottom", cc.Prefab, function(e, t) {
if (e) cc.log("加载原生底部失败"); else {
cc.log("底部原生广告加载成功");
var i = cc.instantiate(t);
cc.director.getScene().addChild(i, 999999);
}
});
cc.loader.loadRes("prefab/xfxsdk/native_top", cc.Prefab, function(e, t) {
if (e) cc.log("加载原生失败"); else {
cc.log("顶部原生广告加载成功");
var i = cc.instantiate(t);
cc.director.getScene().addChild(i, 999999);
}
});
cc.loader.loadRes("prefab/xfxsdk/native", cc.Prefab, function(e, t) {
if (e) cc.log("加载原生失败"); else {
cc.log("原生广告加载成功");
var i = cc.instantiate(t);
cc.director.getScene().addChild(i, 999999);
}
});
};
cc.director.getWinSize().width, cc.director.getWinSize().height;
e.setModalLayerY = function() {};
e.init = function(t, i, n, o) {
var a = "{\n    rewardPosId: '',\n    nativePosId: '',\n    bannerPosId: '',\n    interstitialPosId: ''\n}";
if (!o) {
e.GLog.error("[xfxsdk][init] 缺少必传参数 adConfig");
e.GLog.error("[xfxsdk][init] adConfig 示例:\n" + a);
throw new Error("xfxsdk.init 缺少必传参数 adConfig");
}
for (var s = [ "rewardPosId", "nativePosId", "bannerPosId", "interstitialPosId" ], c = [], r = 0; r < s.length; r++) {
var l = s[r];
Object.prototype.hasOwnProperty.call(o, l) || c.push("adConfig 字段缺失: " + l);
}
if (c.length > 0) {
for (var d = 0; d < c.length; d++) e.GLog.error("[xfxsdk][adConfig] " + c[d]);
e.GLog.error("[xfxsdk][adConfig] 当前 adConfig:", o);
e.GLog.error("[xfxsdk][adConfig] 正确示例:\n" + a);
throw new Error(c.join(" ; "));
}
e.GAd.init({
rewardPosId: o.rewardPosId,
nativePosId: o.nativePosId,
bannerPosId: o.bannerPosId,
interstitialPosId: o.interstitialPosId
});
e.GLog.log(cc.sys.os + ", " + cc.sys.platform);
var u = cc.view.getFrameSize(), h = t.node.getComponent(cc.Canvas);
if (null != h) if (u.width > u.height) {
h.fitHeight = !0;
h.fitWidth = !1;
} else {
h.fitHeight = !1;
h.fitWidth = !0;
if (u.width / u.height > .6) {
h.fitHeight = !0;
h.fitWidth = !0;
}
}
(function() {
if ("yfygamer" == e.GSys.getPF()) {
var o = n.yfy_game_code || "", a = n.yfy_game_app_key || "";
e.YFYGamer.init(o, a);
}
e.GKv.init();
e.GGamer.login(t);
var s = function() {
cc.log(typeof t);
if (e.isUndef(n.useFgui) || n.useFgui) {
e.GLog.log("注意：当前使用FGui");
fgui.addLoadHandler();
n.modalLayerColor ? fgui.UIConfig.modalLayerColor = n.modalLayerColor : fgui.UIConfig.modalLayerColor = new cc.Color(0, 0, 0, 200);
fgui.GRoot.create();
cc.log("初始化fgui");
} else e.GLog.log("注意：当前不使用FGui");
i && i.onInitSuccess();
};
if (e.GSys.getPF() == cc.sys.WECHAT_GAME) {
wx.showShareMenu({
withShareTicket: !0,
menus: [ "shareAppMessage", "shareTimeline" ]
});
var c = wx.getUpdateManager();
c.onCheckForUpdate(function(t) {
e.GLog.log("onCheckForUpdate====", t);
if (t.hasUpdate) {
e.GLog.log("res.hasUpdate====");
c.onUpdateReady(function() {
wx.showModal({
title: "更新提示",
content: "新版本已经准备好，是否重启应用？",
success: function(t) {
e.GLog.log("success====", t);
t.confirm && c.applyUpdate();
}
});
});
c.onUpdateFailed(function() {
wx.showModal({
title: "已经有新版本了哟~",
content: "新版本已经上线啦~，请您删除当前小程序，重新搜索打开哟~"
});
s();
});
} else s();
});
} else if ("qq" == e.GSys.getPF()) {
e.GLog.log("QQ游戏平台");
qq.showShareMenu({
withShareTicket: !0,
menus: [ "qq", "qzone", "wechatFriends", "wechatMoment" ]
});
var r = qq.getUpdateManager();
r.onUpdateReady(function() {
qq.showModal({
title: "更新提示",
content: "新版本已经准备好，是否重启应用？",
success: function(e) {
e.confirm && r.applyUpdate();
}
});
});
r.onUpdateFailed(function() {
s();
});
s();
} else if ("kuaishou" == e.GSys.getPF()) {
e.GLog.log("快手游戏平台");
s();
} else if (n.hotupdate) if (cc.sys.isNative) {
e.GLog.log("准备更新");
cc.loader.loadRes("prefab/hotupdatelayer", cc.Prefab, function(e, t) {
if (e) s(); else {
var i = cc.instantiate(t);
cc.find("Canvas").addChild(i);
i.getComponent("hotupdatelayer").startUpgrade(function() {
s();
});
}
});
} else if (cc.sys.isBrowser) {
e.GLog.log("直接进入");
s();
} else {
if (cc.sys.platform != cc.sys.VIVO_GAME && cc.sys.platform != cc.sys.OPPO_GAME) {
e.GLog.log("小游戏检测版本");
s();
return;
}
s();
} else {
e.GLog.log("跳过热更新，直接进入游戏");
s();
}
})();
};
e.openMiniGameSafearea = function() {
if (e.GSys.getPF() == cc.sys.BYTEDANCE_GAME || e.GSys.getPF() == cc.sys.WECHAT_GAME || "bilibili" == e.GSys.getPF() || "kuaishou" == e.GSys.getPF()) {
var t = e.GSys.getSystemInfo();
e.GLog.log("xfx.GSys.getSystemInfo()", t);
if (null != t.safeArea && t.safeArea.height < t.screenHeight) {
t.safeArea.top;
var i = t.screenHeight - t.safeArea.height;
fgui.GRoot.inst.node.y -= i;
fgui.GRoot.inst.setSize(fgui.GRoot.inst.width, fgui.GRoot.inst.height - i);
}
}
};
e.setGameHide = function(e) {
cc.game.on(cc.game.EVENT_HIDE, function() {
e && e();
});
};
e.setGameShow = function(e) {
cc.game.on(cc.game.EVENT_SHOW, function() {
e && e();
});
};
e.loadPackage = function(t, i, n) {
var o = function(i) {
e.GLog.log("load async... " + t[i].name);
fgui.UIPackage.loadPackage(t[i].name, function() {
e.GLog.log("load async... " + t[i].name + "... ok");
});
};
for (var a in t) o(a);
var s = 0, c = function(t) {
e.GLog.log("load... " + t);
fgui.UIPackage.loadPackage(t, function() {
e.GLog.log("load... ok " + t);
i[s].callback && i[s].callback();
if (++s >= i.length) {
e.GLog.log("load... finish");
n && n();
} else c(i[s].name);
});
};
s < i.length && c(i[s].name);
};
e.loadData = function(t, i) {
void 0 === i && (i = function() {});
cc.resources.loadDir("data", function(t, i) {
i.forEach(function(t) {
e.sysdata[t.name] = t.json;
cc.log("加载" + t.name);
});
});
};
e.isUndef = function(e) {
return "undefined" == typeof e || "undefined" === e;
};
e.addClassLoader = function(e, t) {
this.classStorage[e] = t;
};
e.createClass = function(e, t) {
return new this.classStorage[e](t);
};
e.isLongScreen = function() {
var e = cc.view.getFrameSize();
return e.height / e.width > 1.8;
};
e.addDebugBtn = function(e, t) {
var i = document.getElementsByClassName("toolbar")[0];
if (i) {
var n = document.createElement("div");
n.className = "item";
n.innerHTML = "<button id='" + e + "'>" + e + "</button>";
i.appendChild(n);
document.getElementById(e).onclick = function() {
t();
};
}
};
e.clear = function() {
e.GStorage.clear();
e.GKv.clearAll();
e.Gdata.clearAll();
};
})(xfx || (xfx = {}));

(function(e) {
var t = function() {
function t() {}
t.init = function(e, t, i, n) {
void 0 === e && (e = []);
this.guide = t;
this.finger = i;
this.step = "";
this.index = 0;
this.isEnd = !1;
"function" == typeof n ? this.dialogCB = n : this.dialog = n;
this._guide_flow = e;
};
t.show = function() {
if (!this.isShow) {
this.isShow = !0;
if (e.isUndef(this._guideLayer)) {
this._guideLayer = this.guide;
this._guideLayer.makeFullScreen();
this._guideLayer.addRelation(fgui.GRoot.inst, fgui.RelationType.Size);
this._finger = this.finger;
this._finger.makeFullScreen();
this._finger.addRelation(fgui.GRoot.inst, fgui.RelationType.Size);
fgui.GRoot.inst.addChild(this._guideLayer);
fgui.GRoot.inst.addChild(this._finger);
this._guideLayer.sortingOrder = 99998;
this._finger.sortingOrder = 99999;
} else {
this._guideLayer.visible = !0;
this._finger.visible = !0;
}
}
};
t.hide = function() {
this.isShow = !1;
"undefined" != typeof this._guideLayer && this._guideLayer && (this._guideLayer.visible = !1);
"undefined" != typeof this._finger && this._finger && (this._finger.visible = !1);
if (null != this.customNode) {
this.customNode.removeFromParent();
this.customNode = null;
}
};
t.start = function(i) {
var n = this;
this.isEnd = !1;
if (this.step == i) this.index++; else {
this.step = i;
this.index = 0;
}
cc.log("当前引导", this._guide_flow[this.step][this.index]);
cc.log("step", this.step, this.index);
this.flow = this._guide_flow[this.step];
this.flow[this.index].initFun && this.flow[this.index].initFun();
cc.log("step", this.step, this.index);
this.hide();
cc.log("step", this.step, this.index);
if ("click" == this.flow[this.index].type) {
var o = this.flow[this.index].script();
this.show();
var a = o.localToGlobalRect(0, 0, o.width, o.height);
a = this._guideLayer.globalToLocalRect(a.x, a.y, a.width, a.height);
var s = this._guideLayer.getChild("window");
s.setPosition(a.x, a.y);
s.setSize(a.width, a.height);
this._finger.setPosition(a.x + a.width / 2, a.y + a.height / 2);
this.flow[this.index].custom && (this.customNode = this.flow[this.index].custom(this._guideLayer));
}
if ("end" == this.flow[this.index].type) {
this.end();
cc.game.emit("MSG_EVENT.MSG_引导结束");
}
if ("say" == this.flow[this.index].type) {
cc.log("新手引导 对话");
this.dialogCB && this.dialogCB(this.flow[this.index].data);
if (this.dialog) if (e.isUndef(e.win)) {
this.win = new fgui.Window();
this.win.contentPane = this.dialog;
this.win.center();
this.win.modal = !0;
this.win.show();
this.win.contentPane.getChild("text").text = this.flow[this.index].data;
this.win.contentPane.getChild("closeButton").onClick(function() {
n.win.hide();
n.win.contentPane.getChild("closeButton").clearClick();
t.next();
});
} else {
this.win.show();
this.win.contentPane.getChild("closeButton").onClick(function() {
n.win.hide();
t.next();
});
}
}
"script" == this.flow[this.index].type && this.flow[this.index].script();
if ("timer" == this.flow[this.index].type) {
this.show();
a = (o = this.flow[this.index].script()).localToGlobalRect(0, 0, o.width, o.height);
a = this._guideLayer.globalToLocalRect(a.x, a.y, a.width, a.height);
var c = this._guideLayer.getChild("window");
c.setPosition(a.x, a.y);
c.setSize(a.width, a.height);
this._finger.setPosition(a.x + .7 * a.width, a.y + .6 * a.height);
var r = setTimeout(function() {
clearTimeout(r);
t.next();
}, 1e3 * this.flow[this.index].sec);
}
};
t.next = function() {
this.isEnd || this.start(this.step);
};
t.end = function() {
this.isEnd = !0;
this.hide();
this.flow[this.index].script && this.flow[this.index].script();
};
t.isEnd = !0;
t.customNode = null;
return t;
}();
e.GNewPlayerGuide = t;
})(xfx || (xfx = {}));

(function(e) {
var t = function() {
function t() {}
t.setCenter = function(t, i) {
this.width = t;
this.height = i;
e.GLog.log("cc.director.getWinSize()", cc.director.getWinSize());
};
t.width = cc.director.getWinSize().width;
t.height = cc.director.getWinSize().height;
t.offset_x = 0;
t.offset_y = 0;
return t;
}();
e.GViewConfig = t;
var i = function(t) {
__extends(i, t);
function i() {
return null !== t && t.apply(this, arguments) || this;
}
i.prototype.onBind = function() {};
i.prototype.onUnBind = function() {};
i.prototype.init = function(e) {
"undefined" != typeof this.onMessage && cc.director.on("viewMessage", this.onMessage, this);
this.data = e;
return this;
};
i.prototype.bindComponent = function(e, t) {
var i = this;
void 0 === t && (t = {});
this._view = e;
"undefined" != typeof this.onMessage && cc.director.on("viewMessage", this.onMessage, this);
this.data = t;
this.onBind();
this.getChild("closeButton") && this.getChild("closeButton").onClick(function() {
i.close();
});
return this;
};
i.prototype.onMessage = function(e) {
if (this.socketBinder && "undefined" != typeof this.socketBinder[e.server] && "undefined" != typeof this.socketBinder[e.server][e.action]) {
var t = this.socketBinder[e.server][e.action];
t && t(e);
}
};
i.prototype.bindMessage = function(e, t, i) {
"undefined" == typeof this.socketBinder && (this.socketBinder = {});
"undefined" == typeof this.socketBinder[e] && (this.socketBinder[e] = {});
this.socketBinder[e][t] = i;
};
i.prototype.unBindMessage = function(e, t) {
delete this.socketBinder[e][t];
};
i.prototype.setReturnData = function(e) {
this._returnData = e;
};
i.prototype.getChild = function(e) {
return this.getView().getChild(e);
};
i.prototype.getController = function(e) {
return this.getView().getController(e);
};
i.prototype.getTransition = function(e) {
return this.getView().getTransition(e);
};
i.prototype.onDestroy = function() {
cc.log("onDestroy");
this._view.dispose();
this.unscheduleAllCallbacks();
this.onUnBind();
"undefined" != typeof this.onMessage && cc.director.off("viewMessage", this.onMessage, this);
this.data && this.data.callback && this.data.callback(this._returnData);
};
i.prototype.bindEvent = function(t, i, n) {
e.event.on(t, i, n);
};
i.prototype.unbindEvent = function(t) {
e.event.off(t);
};
i.prototype.getView = function() {
return this._view;
};
i.prototype.close = function() {
this.destroy();
};
i.prototype.bindList = function(e, t, i, n, o) {
e.itemRenderer = i;
e.setVirtual();
e.numItems = t;
e.on(fgui.Event.CLICK_ITEM, n, o);
};
i.prototype.bindList2 = function(e, t, i) {
e.itemRenderer = i;
e.setVirtual();
e.numItems = t;
};
i.prototype.bindListNoVirtual = function(e, t, i, n, o) {
e.itemRenderer = i;
e.numItems = t;
e.on(fgui.Event.CLICK_ITEM, n, o);
};
return i;
}(cc.Component);
e.GViewCommon = i;
var n = function(t) {
__extends(i, t);
function i() {
return null !== t && t.apply(this, arguments) || this;
}
i.prototype.load = function(t, i) {
var n = this;
this._view = fgui.UIPackage.createObject(t, i).asCom;
this._view.makeFullScreen();
fgui.GRoot.inst.addChild(this._view);
e.GLog.log();
this._view.getChild("closeButton") && this._view.getChild("closeButton").onClick(function() {
n.close();
}, this);
};
i.prototype.show = function() {
this.onBind();
return this;
};
return i;
}(e.GViewCommon);
e.GView = n;
var o = function(e) {
__extends(t, e);
function t() {
return null !== e && e.apply(this, arguments) || this;
}
t.prototype.load = function(e, t, i) {
var n = this;
void 0 === i && (i = {});
this.win = new fgui.Window();
this._view = fgui.UIPackage.createObject(e, t).asCom;
this.win.contentPane = this._view;
this.win.center();
this.win.modal = !0;
this.win.show();
Object.keys(i).indexOf("y") >= 0 && (this._view.y += i.y);
this.win.contentPane.getChild("closeButton") && this.win.contentPane.getChild("closeButton").onClick(function() {
n.close();
}, this);
};
t.prototype.close = function(t) {
this.win && this.win.hide();
this.win && (this.win = null);
t && this.setReturnData(t);
e.prototype.close.call(this, t);
};
t.prototype.show = function() {
this.onBind();
return this;
};
t.prototype.showPopup = function() {
this.onBind();
fgui.GRoot.inst.showPopup(this.win);
this.win.x = cc.director.getWinSize().width / 2 - this._view.width / 2;
this.win.y = cc.director.getWinSize().height / 2 - this._view.height / 2;
};
return t;
}(e.GViewCommon);
e.GWindow = o;
})(xfx || (xfx = {}));

(function(e) {
var t = function() {
function t() {}
t.init = function(t) {
void 0 === t && (t = {});
this._adConfig = t;
if (!this._ad_plugin) {
var i = e.GSys.getPF();
e.GLog.log("### [xfxsdk] 当前平台: " + i);
var n = i == cc.sys.WECHAT_GAME, o = "qq" == i || window.qq || !1;
if (n) {
this.setPlugin(e.GWeChat);
wx.showShareMenu({
withShareTicket: !0,
menus: [ "shareAppMessage", "shareTimeline" ]
});
} else if (o) {
this.setPlugin(e.GQQ);
qq.showShareMenu({
withShareTicket: !0,
menus: [ "qq", "qzone", "wechatFriends", "wechatMoment" ]
});
} else i == cc.sys.BYTEDANCE_GAME ? this.setPlugin(e.GByteDance) : "kuaishou" == i ? this.setPlugin(e.GKuaiShou) : "bilibili" == i ? this.setPlugin(e.GBilibili) : i == cc.sys.VIVO_GAME ? this.setPlugin(e.GVivo) : "yfygamer" == i ? this.setPlugin(e.YFYGamer) : this.setPlugin(e.GNative);
this._ad_plugin && this._ad_plugin.setAdConfig(t);
}
};
t.setPlugin = function(t) {
e.GLog.log("### [xfxsdk] 设置广告插件 ###");
this._ad_plugin = t;
e.GLog.log("### [xfxsdk] 初始化广告插件 ###");
this._ad_plugin.init();
};
t.jniRewardAdVerify = function() {
var t = this;
e.GLog.log("### [xfxsdk] 看完广告了 ###");
"free" != e.GSys.getAdSupport() && cc.sys.isNative && Date.parse(new Date().toString()) - this._showAdTime < 2e3 || this._rewardAdCallback && setTimeout(function() {
t._rewardAdCallback && t._rewardAdCallback();
t._rewardAdCallback = !1;
}, 500);
};
t.jniRewardAdFail = function() {
this._rewardAdFailCallback();
};
t.showRewardPosId = function(t, i, n) {
void 0 === n && (n = !1);
e.GLog.log("### [xfxsdk] 激励广告 ###");
this._rewardAdCallback = i;
this._rewardAdFailCallback = n;
var o = e.GSys.getPF(), a = cc.sys.isBrowser && "yfygamer" != o;
if (this._ad_plugin) a ? e.GAd.jniRewardAdVerify() : this._ad_plugin.showReward(i, n); else {
if (a) {
e.GAd.jniRewardAdVerify();
return;
}
cc.sys.isNative && e.GNativeHelper.showReward(t);
}
};
t.showReward = function(t, i) {
void 0 === i && (i = !1);
e.GLog.log("### [xfxsdk] 激励广告 ###");
this._rewardAdCallback = t;
this._rewardAdFailCallback = i;
var n = e.GSys.getPF(), o = "free" == e.GSys.getAdSupport() || cc.sys.isBrowser && "yfygamer" != n;
if (this._ad_plugin) o ? t && t() : this._ad_plugin.showReward(t, i); else {
if (o) {
t && t();
return;
}
cc.sys.isNative && e.GNativeHelper.showReward("");
cc.sys.isBrowser && e.GJsHelper.showReward("", t, i);
}
};
t.showNative = function(t, i, n) {
void 0 === t && (t = "");
void 0 === i && (i = {});
void 0 === n && (n = !1);
e.GLog.log("### [xfxsdk] 原生广告 ###");
var o = cc.view.getFrameSize();
if (o.width / o.height > .6) e.GLog.log("### [xfxsdk] 小屏机 Banner 禁用， ###"); else if (this._ad_plugin) this._ad_plugin.showNative(t, i, n); else {
if (cc.sys.isNative) {
e.GNativeHelper.showNative();
return;
}
if (cc.sys.isBrowser) {
e.GJsHelper.showNative();
return;
}
}
};
t.showNativeVideo = function(t) {
void 0 === t && (t = "");
this._ad_plugin ? this._ad_plugin.showNative(t) : cc.sys.isNative && e.GNativeHelper.showNativeVideo(t);
};
t.showNativeImageText = function(t) {
void 0 === t && (t = "");
this._ad_plugin ? this._ad_plugin.showNative(t) : cc.sys.isNative && e.GNativeHelper.showNativeImageText(t);
};
t.showScreenVideo = function(t) {
void 0 === t && (t = "");
e.GLog.log("### [xfxsdk] 全屏视频 ###");
this._ad_plugin ? this._ad_plugin.showInterstitial() : cc.sys.isNative && e.GNativeHelper.showScreenVideo(t);
};
t.showBanner = function(t) {
void 0 === t && (t = "");
e.GLog.log("### [xfxsdk] Banner 广告 ###");
if (cc.winSize.height / cc.winSize.width < 1.77) e.GLog.log("### [xfxsdk] 小屏机 Banner 禁用， ###"); else if (this._ad_plugin) this._ad_plugin.showBanner(); else {
cc.sys.isBrowser && e.GJsHelper.showBanner();
cc.sys.isNative && e.GNativeHelper.showBanner(t);
}
};
t.setInterstitialCd = function(e) {
this._interstitial_cd = e;
};
t.showInterstitial = function(t) {
void 0 === t && (t = 0);
if (this._interstitial_cd > 0 && e.GDateTime.localTime() - this._interstitial_cd < t) e.GLog.log("插屏冷却: " + (e.GDateTime.localTime() - this._interstitial_cd)); else {
this._interstitial_cd = e.GDateTime.localTime();
e.GLog.log("JS 显示插屏");
if (this._ad_plugin) this._ad_plugin.showInterstitial(); else {
cc.sys.isBrowser && e.GJsHelper.showInterstitial();
cc.sys.isNative && e.GNativeHelper.showInterstitial("");
}
}
};
t.closeNative = function() {
e.GLog.log("### [xfxsdk] 原生 关闭 ###");
if (this._ad_plugin) this._ad_plugin.closeNative(); else {
if (cc.sys.isBrowser) {
e.GJsHelper.closeNative();
return;
}
if (cc.sys.isNative) {
e.GNativeHelper.closeNative();
return;
}
}
};
t.closeBanner = function() {
e.GLog.log("### [xfxsdk] Banner 关闭 ###");
if (this._ad_plugin) this._ad_plugin.closeBanner(); else {
cc.sys.isNative && e.GNativeHelper.closeBanner();
cc.sys.isBrowser && e.GJsHelper.closeBanner();
}
};
t.showSidebar = function(e, t) {
void 0 === t && (t = null);
this._ad_plugin && this._ad_plugin.showSidebar ? this._ad_plugin.showSidebar(e, t) : t && t();
};
t.addShortcut = function(e, t) {
void 0 === t && (t = null);
this._ad_plugin && this._ad_plugin.addShortcut ? this._ad_plugin.addShortcut(e, t) : t && t();
};
t.joke = function() {
if (0 != this._joke_time) {
if (e.GDateTime.localTime() - this._joke_time >= 20) if (e.GToolset.random(1, 100) <= this._joke_rate) {
e.GToolset.random(1, 100) <= 30 ? this.showReward(function() {}) : this.showInterstitial();
this._joke_time = e.GDateTime.localTime();
this._joke_rate = 30;
} else this._joke_rate += 10;
} else this._joke_time = e.GDateTime.localTime();
};
t._rewardAdCallback = null;
t._rewardAdFailCallback = null;
t._showAdTime = 0;
t._adConfig = {
rewardPosId: "",
nativePosId: "",
bannerPosId: "",
interstitialPosId: ""
};
t._wxReward = null;
t._wxBanner = null;
t._wxNative = null;
t._ad_plugin = null;
t._interstitial_cd = 0;
t._joke_time = 0;
t._joke_rate = 30;
t._music_volume = 0;
return t;
}();
e.GAd = t;
})(xfx || (xfx = {}));

(function(e) {
var t = function() {
function t() {}
t.jniLoginSuccess = function(t) {
var i = this;
e.GLog.log("登录成功");
if (this._loginSuccessCallback) {
e.GLog.log("检测到登录成功回调");
setTimeout(function() {
i._loginSuccessCallback(t);
}, 500);
} else e.GLog.log("未检测到登录成功回调");
};
t.jniLoginFail = function() {
this._loginFailCallback && this._loginFailCallback();
};
t.jniSilenceLoginSuccess = function(e) {
var t = this;
this._loginSilenceSuccessCallback && setTimeout(function() {
t._loginSilenceSuccessCallback(e);
}, 500);
};
t.jniSilenceLoginFail = function() {
this._loginSilenceFailCallback && this._loginSilenceFailCallback();
};
t.jniLogout = function(e) {
var t = this;
this._loginOutCallback && setTimeout(function() {
t._loginOutCallback(e);
}, 500);
};
t.silenceLogin = function(e, t) {
this._loginSilenceSuccessCallback = e;
this._loginSilenceFailCallback = t;
cc.sys.isNative ? this.channelSilenceLogin() : this._loginSilenceFailCallback && this._loginSilenceFailCallback();
};
t.login = function(t, i, n) {
var o = this;
void 0 === n && (n = "");
this._loginSuccessCallback = t;
this._loginFailCallback = i;
cc.sys.isNative ? this.channelLogin() : e.GSys.getPF() == cc.sys.HUAWEI_GAME ? qg.gameLoginWithReal({
forceLogin: 1,
appid: n,
success: function() {
o._loginSuccessCallback && o._loginSuccessCallback(JSON.stringify({
cid: "channel_000000"
}));
},
fail: function(e, n) {
7004 != n && 2012 != n || o.login(t, i, e);
7021 == n && o.login(t, i, e);
}
}) : this._loginSuccessCallback && this._loginSuccessCallback(JSON.stringify({
cid: "channel_000000"
}));
};
t.logout = function(e) {
this._loginOutCallback = e;
cc.sys.isNative ? this.channelLogout() : this._loginSuccessCallback && this._loginSuccessCallback(JSON.stringify({}));
};
t.signout = function(e) {
cc.sys.isNative && this.channelSignout(e);
};
t.channelSilenceLogin = function() {
if (cc.sys.isNative) {
cc.sys.os === cc.sys.OS_ANDROID && jsb.reflection.callStaticMethod("org/xfx/sdk/Helper/SdkHelper", "JS_channelSilenceLogin", "()V");
cc.sys.os === cc.sys.OS_IOS && jsb.reflection.callStaticMethod("RootViewController", "JS_channelSilenceLogin");
"OpenHarmony" === cc.sys.os && jsb.reflection.callStaticMethod(!0, "libharmony", "JS_channelSilenceLogin", JSON.stringify("{}"));
}
};
t.channelLogin = function() {
if (cc.sys.isNative) {
cc.sys.os === cc.sys.OS_ANDROID && jsb.reflection.callStaticMethod("org/xfx/sdk/Helper/SdkHelper", "JS_channelLogin", "()V");
cc.sys.os === cc.sys.OS_IOS && jsb.reflection.callStaticMethod("RootViewController", "JS_channelLogin");
"OpenHarmony" === cc.sys.os && jsb.reflection.callStaticMethod(!0, "libharmony", "JS_channelLogin", JSON.stringify("{}"));
}
};
t.channelLogout = function() {
if (cc.sys.isNative) {
cc.sys.os === cc.sys.OS_ANDROID && jsb.reflection.callStaticMethod("org/xfx/sdk/Helper/SdkHelper", "JS_channelLogout", "()V");
cc.sys.os === cc.sys.OS_IOS && jsb.reflection.callStaticMethod("RootViewController", "JS_channelLogout");
"OpenHarmony" === cc.sys.os && jsb.reflection.callStaticMethod(!0, "libharmony", "JS_channelLogout", JSON.stringify("{}"));
}
};
t.channelSignout = function(e) {
if (cc.sys.isNative) {
cc.sys.os === cc.sys.OS_ANDROID && jsb.reflection.callStaticMethod("org/xfx/sdk/Helper/SdkHelper", "JS_channelSignout", "(Ljava/lang/String;)V", e);
cc.sys.os === cc.sys.OS_IOS && jsb.reflection.callStaticMethod("RootViewController", "JS_channelSignout:", e);
"OpenHarmony" === cc.sys.os && jsb.reflection.callStaticMethod(!0, "libharmony", "JS_channelSignout", e);
}
};
t.showSidebar = function(t, i) {
void 0 === i && (i = null);
var n = e.GSys.getPF();
n == cc.sys.BYTEDANCE_GAME && e.GByteDance ? e.GByteDance.showSidebar(t, i) : "kuaishou" == n && e.GKuaiShou ? e.GKuaiShou.showSidebar(t, i) : "bilibili" == n && e.GBilibili ? e.GBilibili.showSidebar(t, i) : i && i();
};
t.addShortcut = function(t, i) {
void 0 === i && (i = null);
var n = e.GSys.getPF();
n == cc.sys.BYTEDANCE_GAME && e.GByteDance ? e.GByteDance.addShortcut(t, i) : "kuaishou" == n && e.GKuaiShou ? e.GKuaiShou.addShortcut(t, i) : "bilibili" == n && e.GBilibili ? e.GBilibili.addShortcut(t, i) : i && i();
};
t.isSidebarLaunch = function() {
var t = e.GSys.getPF();
return t == cc.sys.BYTEDANCE_GAME && e.GByteDance ? e.GByteDance.isSidebarLaunch() : "kuaishou" == t && e.GKuaiShou ? e.GKuaiShou.isSidebarLaunch() : !("bilibili" != t || !e.GBilibili) && e.GBilibili.isSidebarLaunch();
};
t.isDesktopLaunch = function() {
var t = e.GSys.getPF();
return t == cc.sys.BYTEDANCE_GAME && e.GByteDance ? e.GByteDance.isDesktopLaunch() : "kuaishou" == t && e.GKuaiShou ? e.GKuaiShou.isDesktopLaunch() : !("bilibili" != t || !e.GBilibili) && e.GBilibili.isDesktopLaunch();
};
t.sidebarLottery = function(t, i) {
void 0 === i && (i = null);
e.GLog.log("[GChannel] 侧边栏抽奖 - 引导用户跳转侧边栏");
e.GChannel.showSidebar(function() {
e.GLog.log("[GChannel] 侧边栏跳转成功，触发奖励");
t && t();
}, function() {
e.GLog.log("[GChannel] 侧边栏跳转失败");
i && i();
});
};
t.shortcutLottery = function(t, i) {
void 0 === i && (i = null);
e.GLog.log("[GChannel] 桌面快捷方式抽奖 - 引导用户添加桌面快捷方式");
e.GChannel.addShortcut(function() {
e.GLog.log("[GChannel] 桌面快捷方式添加成功，触发奖励");
t && t();
}, function() {
e.GLog.log("[GChannel] 桌面快捷方式添加失败");
i && i();
});
};
t.actionLottery = function(t, i, n) {
void 0 === n && (n = null);
if ("sidebar" === t) e.GChannel.sidebarLottery(i, n); else if ("shortcut" === t) e.GChannel.shortcutLottery(i, n); else {
e.GLog.log("[GChannel] 未知抽奖类型: " + t);
n && n();
}
};
t._loginSuccessCallback = null;
t._loginFailCallback = null;
t._loginSilenceSuccessCallback = null;
t._loginSilenceFailCallback = null;
t._loginOutCallback = null;
return t;
}();
e.GChannel = t;
})(xfx || (xfx = {}));

(function(e) {
var t = function() {
function t() {}
t.jniPayCallback = function(e) {
this._listener && this._listener(e);
};
t.load = function(t) {
cc.sys.isNative && (cc.sys.platform === cc.sys.IOS ? this.jniPayCallback(t) : cc.sys.platform === cc.sys.ANDROID && e.GNativeHelper.payLoad(t));
};
t.pay = function(t, i) {
this._listener = i;
cc.sys.isNative && (cc.sys.platform === cc.sys.IOS ? this.jniPayCallback(t) : cc.sys.platform === cc.sys.ANDROID && e.GNativeHelper.pay(t));
};
return t;
}();
e.GPay = t;
})(xfx || (xfx = {}));

(function(e) {
var t = function() {
function e() {}
e.getQueryString = function(e) {
var t, i;
if (!cc.sys.isBrowser) return null;
try {
var n = "undefined" != typeof window && (null === (i = null === (t = window) || void 0 === t ? void 0 : t.location) || void 0 === i ? void 0 : i.search) ? window.location.search : "";
if (!n || n.length <= 1) return null;
var o = new URLSearchParams(n).get(e);
return null !== o ? decodeURIComponent(o) : null;
} catch (e) {
return null;
}
};
e.get = function(e) {
if (void 0 === e.url) throw new Error("GET 缺少请求地址");
if (void 0 === e.success) throw new Error("GET 缺少接收方法");
var t = new XMLHttpRequest(), i = !1, n = null;
t.onreadystatechange = function() {
if (!i) {
clearTimeout(n);
if (4 == t.readyState && t.status >= 200 && t.status < 400) {
var o = t.responseText;
e.success(o);
}
}
};
var o = "";
if (void 0 !== e.data) {
Object.keys(e.data).forEach(function(t) {
o = o + t + "=" + e.data[t] + "&";
});
cc.log(o);
}
cc.log("HTTP 请求 : GET", e.url + "?" + o);
"" == o ? t.open("GET", e.url, !0) : t.open("GET", e.url + "?" + o, !0);
t.send();
n = setTimeout(function() {
i = !0;
t.abort();
e.fail && e.fail();
}, e.timeout ? e.timeout : 3e3);
};
e.post = function(e) {
if (void 0 === e.url) throw new Error("POST 缺少请求地址");
if (void 0 === e.success) throw new Error("POST 缺少接收方法");
var t = new XMLHttpRequest();
t.onreadystatechange = function() {
if (4 == t.readyState && t.status >= 200 && t.status < 400) {
var i = t.responseText;
cc.log(i);
e.success(i);
}
4 == t.readyState && 0 == t.status && e.faild && e.faild();
};
var i = "";
if (void 0 !== e.data) {
Object.keys(e.data).forEach(function(t) {
i = i + t + "=" + e.data[t] + "&";
});
cc.log(i);
}
t.open("POST", e.url, !0);
t.setRequestHeader("Content-Type", "application/x-www-form-urlencoded");
t.send(i);
};
return e;
}();
e.GHttp = t;
})(xfx || (xfx = {}));

(function(e) {
var t = function() {
function t() {
this.ws = null;
this.max_try_times = 10;
this.encrypt = !0;
this.is_debug = !0;
this.ping_cycle = 20;
this.close_status = !1;
this.in_game = !0;
this.key = "";
this.cer = "";
this.host = "";
this.delay = !1;
}
t.inst = function() {
null == t._inst && (t._inst = new t());
return t._inst;
};
t.prototype.setSslCer = function(e) {
this.cer = e;
};
t.prototype.setDebug = function(e) {
this.is_debug = e;
};
t.prototype.setEncrypt = function(e) {
this.encrypt = e;
};
t.prototype.setSignKey = function(e) {
this.key = e;
};
t.prototype.connect = function(e) {
var t = this;
void 0 === e && (e = "");
this.host = e;
"" != this.cer ? cc.loader.loadRes(this.cer, function(e, i) {
t.cer = i.url;
t._connect();
}) : this._connect();
};
t.prototype.atos = function(e) {
for (var t, i = 0, n = e.length, o = ""; t = e[i++]; ) o += String.fromCharCode(t > 223 && t < 240 && i < n - 1 ? (15 & t) << 12 | (63 & e[i++]) << 6 | 63 & e[i++] : t > 127 && i < n ? (31 & t) << 6 | 63 & e[i++] : t);
return o;
};
t.prototype._connect = function() {
var t = this;
if ("" != this.host) {
if ("" != this.cer) {
this.cer;
this.ws = new WebSocket(this.host, null);
} else this.ws = new WebSocket(this.host);
this.ws.onopen = function() {
t.times = 0;
t.delay_posted = [];
cc.director.emit("wsConnect");
t.close_status = !1;
};
this.ws.onmessage = function(i) {
cc.log(i);
if (t.delay) {
var n = e.GToolset.socketDecode(i.data), o = (n = JSON.parse(n)).server + "." + n.action;
t.delay_posted[o] = !1;
}
cc.director.emit("wsMessage", i.data);
};
this.ws.onclose = function() {
if (!t.close_status) {
setTimeout(function() {
e.GLog.log("[xfxsdk] 尝试重连服务器");
t.times++;
t.ws && t.ws.close();
t.connect(t.host);
}, 3e3);
cc.director.emit("wsFail");
}
};
this.ws.onerror = function(t) {
e.GLog.error("[xfxsdk] ", t);
};
cc.game.on(cc.game.EVENT_HIDE, function() {}, this);
cc.game.on(cc.game.EVENT_SHOW, function() {}, this);
this.startHeartBeat();
} else e.GLog.error("[xfxsdk] 请先设置websocket服务器地址");
};
t.prototype.sendHeartBeat = function() {
this.ws.send("ping");
this.startHeartBeat();
};
t.prototype.startHeartBeat = function() {
var e = this;
setTimeout(function() {
e.sendHeartBeat();
}, 3e4);
};
t.prototype.onOpen = function(e, t) {
cc.director.on("wsConnect", e, t);
};
t.prototype.onMessage = function(e, t) {
cc.director.on("wsMessage", e, t);
};
t.prototype.offMessage = function(e, t) {
cc.director.off("wsMessage", e, t);
};
t.prototype.onClose = function(e) {
cc.director.on("wsClose", e);
};
t.prototype.request = function(t, i, n) {
void 0 === t && (t = "Index");
void 0 === i && (i = "index");
void 0 === n && (n = {});
var o = JSON.stringify(n);
o = o.replace(/\\/g, "");
var a = {
server: t,
action: i,
data: n,
sign: md5(o + t + i + this.key)
};
this.send(a);
e.GLog.log("[socket posted]");
e.GLog.log(this.delay_posted);
};
t.prototype.openDelay = function(e) {
void 0 === e && (e = []);
this.delay = !0;
this.delay_ignore = e;
};
t.prototype.closeDelay = function() {
this.delay = !1;
};
t.prototype.send = function(t, i) {
void 0 === i && (i = !1);
if ("undefined" != typeof this.ws && null != this.ws && 1 == this.ws.readyState) {
if ("object" == typeof t) {
this.is_debug && e.GLog.log("[socket send]", JSON.stringify(t));
this.ws.send(JSON.stringify(t));
} else {
this.is_debug && e.GLog.log("[socket send]", t);
this.ws.send(t);
}
i && i();
}
};
t.prototype.close = function() {
this.close_status = !0;
this.ws.close();
};
t._inst = null;
return t;
}();
e.GSocket = t;
})(xfx || (xfx = {}));

(function(e) {
var t = function() {
function t(e) {
this.url = e;
this.websocket = null;
this.promisePool = {};
this.reconnectInterval = 3e3;
this.closeConfig = {
resolve: null,
closing: !1
};
}
t.prototype.tokenCheck = function() {};
t.prototype.connect = function() {
var t = this;
return new Promise(function(i, n) {
if (t.websocket && t.websocket.readyState === WebSocket.OPEN) i(t); else {
t.websocket = new WebSocket(t.url);
t.websocket.addEventListener("open", function() {
e.GLog.log("[xfxsdk] WebSocket connection established.");
i(t);
});
t.websocket.addEventListener("message", function(e) {
var i = e.data, n = (i.name, i.content.token);
if (n && t.promisePool[n]) {
t.promisePool[n].resolve(e);
delete t.promisePool[n];
}
});
t.websocket.addEventListener("error", function(t) {
e.GLog.error("[xfxsdk] WebSocket error:", t);
n(t);
});
t.websocket.addEventListener("close", function() {
e.GLog.log("[xfxsdk] WebSocket connection closed.");
t.closeConfig.closing || t.reconnect();
t.closeConfig.closing = !1;
});
}
});
};
t.prototype.reconnect = function() {
var t = this;
if (!this.websocket || this.websocket.readyState !== WebSocket.OPEN) {
this.websocket = null;
setTimeout(function() {
return __awaiter(t, void 0, void 0, function() {
var t;
return __generator(this, function(i) {
switch (i.label) {
case 0:
i.trys.push([ 0, 2, , 3 ]);
return [ 4, this.connect() ];

case 1:
i.sent();
return [ 3, 3 ];

case 2:
t = i.sent();
e.GLog.error("[xfxsdk] WebSocket reconnect failed:", t);
return [ 3, 3 ];

case 3:
return [ 2 ];
}
});
});
}, this.reconnectInterval);
}
};
t.prototype.open = function() {
return this.connect();
};
t.prototype.close = function() {
this.closeConfig.closing = !0;
this.websocket.close();
};
t.prototype.send = function(e, t) {
var i = this;
return new Promise(function(n, o) {
var a = function() {
if (i.websocket && i.websocket.readyState === WebSocket.OPEN) {
i.websocket.send(JSON.stringify({
name: e,
content: t
}));
i.promisePool[t.token] = {
content: t,
resolve: n,
reject: o,
name: e
};
} else setTimeout(a, 100);
};
a();
});
};
return t;
}();
e.GSocket2 = t;
})(xfx || (xfx = {}));

(function(e) {
var t = function() {
function t() {}
t.init = function() {
if ("bilibili" == e.GSys.getPF()) {
var t = bl.getLaunchOptionsSync && bl.getLaunchOptionsSync();
e.GLog.log("B站 launchOptions:", t);
}
};
t.setAdConfig = function(e) {
this._adConfig = e;
};
t.showReward = function(e, t) {
var i = this;
this._rewardAdCallback = e;
this._rewardAdFailCallback = t;
if ("undefined" != typeof bl) {
if (!this._rewardedVideoAd && bl.createRewardedVideoAd && this._adConfig.rewardPosId) {
this._rewardedVideoAd = bl.createRewardedVideoAd({
adUnitId: this._adConfig.rewardPosId
});
this._rewardedVideoAd.onClose(function(e) {
e && e.isEnded || void 0 === e ? i._rewardAdCallback && i._rewardAdCallback() : i._rewardAdFailCallback && i._rewardAdFailCallback();
});
}
if (this._rewardedVideoAd) {
bl.reportScene && bl.reportScene({
sceneId: 1007
});
this._rewardedVideoAd.load().then(function() {
return i._rewardedVideoAd.show();
}).catch(function() {
t && t();
});
} else t && t();
} else t && t();
};
t.checkSideabr = function(e) {
bl.onShow && bl.onShow(function(t) {
"021036" == t.scene && e && e();
});
};
t.checkShortcut = function(e) {
bl.onShow && bl.onShow(function(t) {
"10002" == t.scene && e && e();
});
};
t.isSidebarLaunch = function() {
var e = bl.getLaunchOptionsSync && bl.getLaunchOptionsSync();
return !(!e || !e.scene) && "021036" == e.scene;
};
t.isDesktopLaunch = function() {
var e = bl.getLaunchOptionsSync && bl.getLaunchOptionsSync();
return !(!e || !e.scene) && "10002" == e.scene;
};
t.showSidebar = function(e, t) {
"undefined" != typeof bl && bl.navigateToScene ? bl.navigateToScene({
scene: "sidebar",
success: function() {
e && e();
},
fail: function() {
t && t();
}
}) : t && t();
};
t.addShortcut = function(e, t) {
"undefined" != typeof bl && bl.addShortcut ? bl.addShortcut({
success: function() {
e && e();
},
fail: function() {
t && t();
}
}) : t && t();
};
t.showNative = function(e, t, i) {
void 0 === e && (e = "");
void 0 === t && (t = {});
void 0 === i && (i = !1);
};
t.showBanner = function() {};
t.showInterstitial = function() {};
t.closeNative = function() {};
t.closeBanner = function() {};
t._rewardAdCallback = null;
t._rewardAdFailCallback = null;
t._adConfig = {
rewardPosId: "",
nativePosId: "",
bannerPosId: "",
interstitialPosId: ""
};
t._rewardedVideoAd = null;
return t;
}();
e.GBilibili = t;
})(xfx || (xfx = {}));

(function(e) {
var t = function() {
function t() {}
t.init = function(t, i, n) {
var o = this;
if (e.GSys.getPF() == cc.sys.BYTEDANCE_GAME) {
tt.getGameRecorderManager().onStart(function() {
e.GLog.log("开始录屏");
t && t();
});
tt.getGameRecorderManager().onStop(function(t) {
e.GLog.log("停止录屏");
o.record_file = t.videoPath;
o.btn_stop.visible = !1;
o.btn_share.visible = !0;
i && i();
});
tt.getGameRecorderManager().onError(function() {
e.GLog.log("录屏出错了");
n && n();
});
var a = tt.getLaunchOptionsSync();
e.GLog.log("launchOptions:", a);
this.reportRegister();
}
};
t.bind = function(t, i, n, o) {
if (e.GSys.getPF() == cc.sys.BYTEDANCE_GAME) {
t.clearClick();
i.clearClick();
n.clearClick();
t.onClick(function() {
e.GByteDance.record(300);
});
i.onClick(function() {
e.GByteDance.stop();
});
n.onClick(function() {
e.GByteDance.share(o);
});
this.btn_record = t;
this.btn_stop = i;
this.btn_share = n;
this.btn_record.visible = !0;
this.btn_stop.visible = !1;
this.btn_share.visible = !1;
cc.log("开始录制时间：" + this.start_record_time);
cc.log("结束录制时间：" + this.end_record_time);
if (this.start_record_time > this.end_record_time) {
this.btn_record.visible = !1;
this.btn_stop.visible = !0;
}
if (this.end_record_time > this.start_record_time) {
this.btn_stop.visible = !1;
this.btn_share.visible = !0;
}
} else {
t.visible = !1;
i.visible = !1;
n.visible = !1;
}
};
t.record = function(t) {
if (e.GSys.getPF() == cc.sys.BYTEDANCE_GAME) {
this.record_file = "";
tt.getGameRecorderManager().start({
duration: t
});
this.start_record_time = Date.parse(new Date()) / 1e3;
this.btn_record.visible = !1;
this.btn_stop.visible = !0;
}
};
t.stop = function() {
if (e.GSys.getPF() == cc.sys.BYTEDANCE_GAME) {
tt.getGameRecorderManager().stop();
this.end_record_time = Date.parse(new Date()) / 1e3;
this.btn_stop.visible = !1;
this.btn_share.visible = !0;
}
};
t.share = function(t) {
if (e.GSys.getPF() == cc.sys.BYTEDANCE_GAME) {
this.btn_record.visible = !0;
this.btn_stop.visible = !1;
this.btn_share.visible = !1;
if (this.end_record_time - this.start_record_time < 4) tt.showToast({
title: "录屏小于4秒",
duration: 2e3
}); else if ("" !== this.record_file) {
e.GLog.log("videoPath = " + this.record_file);
tt.shareAppMessage({
channel: "video",
title: "",
desc: "",
imageUrl: "",
templateId: "",
query: "",
extra: {
videoPath: this.record_file,
videoTopics: [ "#" + t ],
hashtag_list: [ "#" + t ],
withVideoId: !0
},
success: function(t) {
e.GLog.log(t.videoId);
e.GLog.log("视频分享成功");
},
fail: function(t) {
e.GLog.log(t);
tt.showToast({
title: "视频分享失败",
duration: 2e3
});
}
});
} else tt.showToast({
title: "录屏小于4秒",
duration: 2e3
});
}
};
t.setAdConfig = function(t) {
var i = this;
e.GLog.log("抖音广告参数设置");
this._adConfig = t;
if (tt.createRewardedVideoAd) {
this._wxReward = tt.createRewardedVideoAd({
adUnitId: this._adConfig.rewardPosId
});
this._wxReward.onError(function(t) {
e.GLog.log(t.errMsg);
});
this._wxReward.onClose(function(t) {
t && t.isEnded || void 0 === t ? e.GAd.jniRewardAdVerify() : e.GAd.jniRewardAdFail();
});
this._wxReward.load();
}
if (this._adConfig.bannerPosId) {
var n = tt.getSystemInfoSync().windowWidth, o = tt.getSystemInfoSync().windowHeight, a = Math.max(n, 200);
this._wxBanner = tt.createBannerAd({
adUnitId: this._adConfig.bannerPosId,
adIntervals: 30,
style: {
width: a
}
});
this._wxBanner.onResize(function(e) {
i._wxBanner.style.top = o - e.height;
i._wxBanner.style.left = (n - e.width) / 2;
});
this._wxBanner.onError(function(t) {
e.GLog.log("广告ERROR");
e.GLog.log(t);
});
this._wxBanner.onLoad(function() {
e.GLog.log("banner 加载成功");
});
}
};
t.showReward = function(t, i) {
var n = this;
e.GAd._rewardAdCallback = t;
e.GAd._rewardAdFailCallback = i;
var o = function() {
n._wxReward.load().then(function() {
return a();
}).catch(function() {
e.GLog.log("激励视频 广告显示失败");
});
}, a = function() {
n.reportImpression();
n._wxReward.show().catch(function() {
o();
});
};
if (this._wxReward) {
e.GLog.log("显示抖音激励视频");
o();
}
};
t.showNative = function(e) {
void 0 === e && (e = {});
this._wxBanner && this._wxBanner.show();
};
t.isToutiao = function() {
if (e.GSys.getPF() != cc.sys.BYTEDANCE_GAME) return !1;
var t = tt.getSystemInfoSync();
return "Toutiao" == t.appName || "news_article_lite" == t.appName;
};
t.showBanner = function() {
this._wxBanner && this._wxBanner.show();
};
t.showInterstitial = function() {
var t = null;
tt.createInterstitialAd && (t = tt.createInterstitialAd({
adUnitId: this._adConfig.interstitialPosId
}));
t && t.show().catch(function(t) {
e.GLog.error(t);
});
};
t.closeNative = function() {
this._wxBanner && this._wxBanner.hide();
};
t.closeBanner = function() {
this._wxBanner && this._wxBanner.hide();
};
t.showSidebar = function(t, i) {
e.GSys.getPF() == cc.sys.BYTEDANCE_GAME && "undefined" != typeof tt && tt.showMoreGamesModal ? tt.navigateToScene({
scene: "sidebar",
success: function() {
t && t();
},
fail: function(t) {
e.GLog.log("跳转侧边栏失败:", t);
i && i();
}
}) : i && i();
};
t.addShortcut = function(t, i) {
e.GSys.getPF() == cc.sys.BYTEDANCE_GAME && "undefined" != typeof tt && tt.addShortcut ? tt.addShortcut({
success: function() {
t && t();
},
fail: function() {
i && i();
}
}) : i && i();
};
t.isFeedScene = function() {
if (e.GSys.getPF() != cc.sys.BYTEDANCE_GAME) return !1;
var t = tt.getLaunchOptionsSync();
return !(!t.scene || !t.scene.endsWith("3041"));
};
t.isSidebarLaunch = function() {
if (e.GSys.getPF() != cc.sys.BYTEDANCE_GAME) return !1;
var t = tt.getLaunchOptionsSync();
return !(!t.scene || !t.scene.endsWith("3042"));
};
t.isDesktopLaunch = function() {
if (e.GSys.getPF() != cc.sys.BYTEDANCE_GAME) return !1;
var t = tt.getLaunchOptionsSync();
return !(!t.scene || !t.scene.endsWith("3043"));
};
t.reportScene = function(t) {
void 0 === t && (t = 7001);
e.GSys.getPF() == cc.sys.BYTEDANCE_GAME && tt.reportScene({
sceneId: t
});
};
t.getLaunchClickid = function() {
if (e.GSys.getPF() != cc.sys.BYTEDANCE_GAME) return "";
var t = tt.getLaunchOptionsSync();
e.GLog.log("launchOptions:", t);
return t && t.query && t.query.clickid || "";
};
t.reportEvent = function(t, i, n, o) {
void 0 === i && (i = {});
if (e.GSys.getPF() == cc.sys.BYTEDANCE_GAME) {
o || (o = e.GByteDance.getLaunchClickid());
if (o) {
var a = {
event_type: t,
context: {
ad: {
callback: o
}
},
timestamp: Date.now()
};
void 0 !== i.matchType && (a.context.ad.match_type = i.matchType);
var s = tt.getSystemInfoSync().platform.toLowerCase();
"ios" !== s && "android" !== s || (a.context.device = {
platform: s
});
void 0 !== i.eventWeight ? a.event_weight = i.eventWeight : void 0 !== i.payAmount && i.payAmount > 0 && (a.event_weight = i.payAmount / 100);
i.outerEventId && (a.outer_event_id = i.outerEventId);
var c = {};
void 0 !== i.payAmount && i.payAmount > 0 && (c.pay_amount = i.payAmount);
void 0 !== i.payType && (c.pay_type = i.payType);
void 0 !== i.gameroleId && (c.gamerole_id = i.gameroleId);
void 0 !== i.gameroleSum && (c.gamerole_sum = i.gameroleSum);
void 0 !== i.level && (c.level = i.level);
void 0 !== i.levelValue && (c.level_value = i.levelValue);
void 0 !== i.itemType && (c.item_type = i.itemType);
void 0 !== i.itemId && (c.item_id = i.itemId);
void 0 !== i.sectionType && (c.section_type = i.sectionType);
void 0 !== i.sectionId && (c.section_id = i.sectionId);
void 0 !== i.sectionName && (c.section_name = i.sectionName);
void 0 !== i.sectionSum && (c.section_sum = i.sectionSum);
void 0 !== i.mainSectionNo && (c.main_section_no = i.mainSectionNo);
void 0 !== i.questType && (c.quest_type = i.questType);
void 0 !== i.questId && (c.quest_id = i.questId);
void 0 !== i.questName && (c.quest_name = i.questName);
void 0 !== i.gameTime && (c.game_time = i.gameTime);
void 0 !== i.shopId && (c.shop_id = i.shopId);
void 0 !== i.lotteryTime && (c.lottery_time = i.lotteryTime);
void 0 !== i.lotterySum && (c.lottery_sum = i.lotterySum);
void 0 !== i.tokenType && (c.token_type = i.tokenType);
void 0 !== i.tokenId && (c.token_id = i.tokenId);
void 0 !== i.resourceName && (c.resource_name = i.resourceName);
void 0 !== i.resourceType && (c.resource_type = i.resourceType);
void 0 !== i.competeType && (c.compete_type = i.competeType);
void 0 !== i.isSuccess && (c.is_sucess = i.isSuccess);
void 0 !== i.isTutorialDone && (c.is_success = i.isTutorialDone);
void 0 !== i.gameOrderId && (c.game_order_id = i.gameOrderId);
void 0 !== i.productId && (c.product_id = i.productId);
void 0 !== i.productName && (c.product_name = i.productName);
if (i.extra) for (var r in i.extra) c[r] = i.extra[r];
Object.keys(c).length > 0 && (a.properties = c);
e.GLog.log("[ByteDance] 回传 " + t + ":", JSON.stringify(a));
tt.request({
url: "https://analytics.oceanengine.com/api/v2/conversion",
method: "POST",
header: {
"Content-Type": "application/json"
},
data: a,
success: function(t) {
e.GLog.log("[ByteDance] 回传成功:", t);
n && n(!0, t);
},
fail: function(t) {
e.GLog.log("[ByteDance] 回传失败:", t);
n && n(!1, t);
}
});
} else {
e.GLog.log("[ByteDance] clickid 为空，跳过回传: " + t);
n && n(!1);
}
} else {
e.GLog.log("[ByteDance] 非抖音环境，跳过回传");
n && n(!1);
}
};
t.reportActive = function(e, t) {
this.reportEvent("active", {}, e, t);
};
t.reportRegister = function(e, t, i) {
this.reportEvent("active_register", e || {}, t, i);
};
t.reportLogin = function(e, t, i) {
this.reportEvent("login", e || {}, t, i);
};
t.reportPay = function(e, t, i, n) {
this.reportEvent("active_pay", __assign({
payAmount: e
}, t), i, n);
};
t.reportNextDayOpen = function(e, t) {
this.reportEvent("next_day_open", {}, e, t);
};
t.reportImpression = function(e, t) {
this.reportEvent("impression", {
matchType: 1
}, e, t);
};
t.reportCreateRole = function(e, t, i) {
this.reportEvent("create_role", e, t, i);
};
t.reportTutorialDone = function(e, t) {
this.reportEvent("game_addiction", {
isTutorialDone: "true"
}, e, t);
};
t.reportLevelUp = function(e, t, i) {
this.reportEvent("level_up", e, t, i);
};
t.reportSectionComplete = function(e, t, i) {
this.reportEvent("game_addiction", {
sectionId: e.sectionId,
sectionName: e.sectionName,
sectionType: e.sectionType,
mainSectionNo: e.mainSectionNo,
sectionSum: e.sectionSum
}, t, i);
};
t.reportQuestComplete = function(e, t, i) {
this.reportEvent("game_addiction", e, t, i);
};
t.reportLottery = function(e, t, i) {
this.reportEvent("game_addiction", e, t, i);
};
t.reportGameTime = function(e, t, i) {
this.reportEvent("game_addiction", {
gameTime: e
}, t, i);
};
t.reportShopVisit = function(e, t, i) {
this.reportEvent("game_addiction", e, t, i);
};
t.reportCompete = function(e, t, i) {
this.reportEvent("game_addiction", e, t, i);
};
t.reportResource = function(e, t, i) {
this.reportEvent("game_addiction", e, t, i);
};
t.reportActiveRegister = function(e, t) {
this.reportRegister(void 0, t, e);
};
t.reportActivePay = function(e, t, i) {
this.reportPay(e, void 0, i, t);
};
t.start_record_time = 0;
t.end_record_time = 0;
t.record_file = "";
t._init = !1;
t._bind = !1;
t._rewardAdCallback = null;
t._rewardAdFailCallback = null;
t._showAdTime = 0;
t._adConfig = {
rewardPosId: "",
nativePosId: "",
bannerPosId: "",
interstitialPosId: ""
};
t._wxReward = null;
t._wxBanner = null;
t._wxNative = null;
return t;
}();
e.GByteDance = t;
})(xfx || (xfx = {}));

(function(e) {
var t = function() {
function t() {}
t.init = function() {
if (e.GSys.getPF() == cc.sys.HUAWEI_GAME) {
var t = qg.getSystemInfoSync();
e.GLog.log("华为 systemInfo:", t);
}
};
t.autoSize = function() {
var t = e.GSys.getSystemInfo().safeArea.top;
fgui.GRoot.inst.node.y -= t;
fgui.GRoot.inst.setSize(fgui.GRoot.inst.width, fgui.GRoot.inst.height - t);
};
t.setAdConfig = function(t) {
var i = this;
e.GLog.log("华为广告参数设置");
this._adConfig = t;
this._wxReward = qg.createRewardedVideoAd({
adUnitId: this._adConfig.rewardPosId,
success: function() {
e.GLog.log("ad demo : loadAndShowVideoAd createRewardedVideoAd success");
},
fail: function(t, i) {
e.GLog.log("ad demo : loadAndShowVideoAd createRewardedVideoAd fail: " + t + "," + i);
},
complete: function() {
e.GLog.log("ad demo : loadAndShowVideoAd createRewardedVideoAd complete");
}
});
this._wxReward.onLoad(function() {
e.GLog.log("ad demo :ad loaded.");
});
this._wxReward.onError(function(t) {
e.GLog.error("load ad error:" + JSON.stringify(t));
t.errCode, t.errMsg;
});
this._wxReward.onClose(function(t) {
e.GLog.log("ad onClose: " + t.isEnded);
if (t && t.isEnded || void 0 === t) {
e.GLog.log("播放激励视频结束，给予奖励");
i._rewardAdCallback();
} else {
e.GLog.log("播放没结束，不给予奖励");
i._rewardAdFailCallback();
}
});
this._wxReward.load();
};
t.showReward = function(e, t) {
this._rewardAdCallback = e;
this._rewardAdFailCallback = t;
this._wxReward.show();
this._wxReward.load();
};
t.showNative = function(t) {
void 0 === t && (t = {});
this._wxNative && this._wxNative.destroy();
this._wxNative = null;
this._wxNative = wx.createCustomAd({
adUnitId: this._adConfig.nativePosId,
adIntervals: 30,
style: t
});
this._wxNative.onError(function(t) {
e.GLog.log(t.errMsg);
});
this._wxNative.show();
};
t.showBanner = function() {
this._wxBanner && this._wxBanner.show();
};
t.showInterstitial = function() {
var t = this;
this.interstitialAd && this.interstitialAd.show().catch(function(i) {
e.GLog.error(i);
t.interstitialAd = wx.createInterstitialAd({
adUnitId: t._adConfig.interstitialPosId
});
var n = function() {
t.interstitialAd = wx.createInterstitialAd({
adUnitId: t._adConfig.interstitialPosId
});
};
t.interstitialAd.offClose(n);
t.interstitialAd.onClose(n);
});
};
t.closeNative = function() {
this._wxNative && this._wxNative.hide();
};
t.closeBanner = function() {
this._wxBanner && this._wxBanner.hide();
};
t._rewardAdCallback = null;
t._rewardAdFailCallback = null;
t._showAdTime = 0;
t._adConfig = {
rewardPosId: "",
nativePosId: "",
bannerPosId: "",
interstitialPosId: ""
};
t._wxReward = null;
t._wxBanner = null;
t._wxNative = null;
t.interstitialAd = null;
return t;
}();
e.GHuawei = t;
})(xfx || (xfx = {}));

(function(e) {
var t = function() {
function t() {}
t.init = function(t, i, n) {
var o = this;
if ("kuaishou" == e.GSys.getPF()) {
ks.getGameRecorderManager().onStart(function() {
e.GLog.log("快手 开始录屏");
t && t();
});
ks.getGameRecorderManager().onStop(function(t) {
e.GLog.log("快手 停止录屏");
o.record_file = t.videoPath;
o.btn_stop.visible = !1;
o.btn_share.visible = !0;
i && i();
});
ks.getGameRecorderManager().onError(function() {
e.GLog.log("快手 录屏出错了");
n && n();
});
}
};
t.bind = function(t, i, n, o) {
if ("kuaishou" == e.GSys.getPF()) {
t.clearClick();
i.clearClick();
n.clearClick();
t.onClick(function() {
e.GKuaiShou.record(300);
});
i.onClick(function() {
e.GKuaiShou.stop();
});
n.onClick(function() {
e.GKuaiShou.share(o);
});
this.btn_record = t;
this.btn_stop = i;
this.btn_share = n;
this.btn_record.visible = !0;
this.btn_stop.visible = !1;
this.btn_share.visible = !1;
cc.log("开始录制时间：" + this.start_record_time);
cc.log("结束录制时间：" + this.end_record_time);
if (this.start_record_time > this.end_record_time) {
this.btn_record.visible = !1;
this.btn_stop.visible = !0;
}
if (this.end_record_time > this.start_record_time) {
this.btn_stop.visible = !1;
this.btn_share.visible = !0;
}
} else {
t.visible = !1;
i.visible = !1;
n.visible = !1;
}
};
t.record = function(t) {
if ("kuaishou" == e.GSys.getPF()) {
this.record_file = "";
ks.getGameRecorderManager().start({
duration: t
});
this.start_record_time = Date.parse(new Date()) / 1e3;
this.btn_record.visible = !1;
this.btn_stop.visible = !0;
}
};
t.stop = function() {
if ("kuaishou" == e.GSys.getPF()) {
ks.getGameRecorderManager().stop();
this.end_record_time = Date.parse(new Date()) / 1e3;
this.btn_stop.visible = !1;
this.btn_share.visible = !0;
}
};
t.share = function(t) {
if ("kuaishou" == e.GSys.getPF()) {
this.btn_record.visible = !0;
this.btn_stop.visible = !1;
this.btn_share.visible = !1;
if (this.end_record_time - this.start_record_time < 4) ks.showToast({
title: "录屏小于4秒",
duration: 2e3
}); else if ("" !== this.record_file) {
e.GLog.log("videoPath = " + this.record_file);
ks.shareAppMessage({
channel: "video",
title: "",
desc: "",
imageUrl: "",
templateId: "",
query: "",
extra: {
videoPath: this.record_file,
videoTopics: [ "#" + t ],
hashtag_list: [ "#" + t ],
withVideoId: !0
},
success: function(t) {
e.GLog.log(t.videoId);
e.GLog.log("视频分享成功");
},
fail: function(t) {
e.GLog.log(t);
ks.showToast({
title: "视频分享失败",
duration: 2e3
});
}
});
} else ks.showToast({
title: "录屏小于4秒",
duration: 2e3
});
}
};
t.setAdConfig = function(t) {
var i = this;
e.GLog.log("快手广告参数设置");
this._adConfig = t;
if (ks.createRewardedVideoAd) {
this._ksReward = ks.createRewardedVideoAd({
adUnitId: this._adConfig.rewardPosId
});
this._ksReward.onError(function(t) {
e.GLog.log(t.errMsg);
});
this._ksReward.onClose(function(t) {
t && t.isEnded || void 0 === t ? e.GAd.jniRewardAdVerify() : e.GAd.jniRewardAdFail();
});
this._ksReward.load();
}
if (this._adConfig.bannerPosId) {
var n = ks.getSystemInfoSync().windowWidth, o = ks.getSystemInfoSync().windowHeight, a = Math.max(n, 200);
this._ksBanner = ks.createBannerAd({
adUnitId: this._adConfig.bannerPosId,
adIntervals: 30,
style: {
width: a
}
});
this._ksBanner.onResize(function(e) {
i._ksBanner.style.top = o - e.height;
i._ksBanner.style.left = (n - e.width) / 2;
});
this._ksBanner.onError(function(t) {
e.GLog.log("广告ERROR");
e.GLog.log(t);
});
this._ksBanner.onLoad(function() {
e.GLog.log("banner 加载成功");
});
}
};
t.showReward = function(t, i) {
var n = this;
e.GAd._rewardAdCallback = t;
e.GAd._rewardAdFailCallback = i;
var o = function() {
n._ksReward.load().then(function() {
return a();
}).catch(function() {
e.GLog.log("快手 激励视频 广告显示失败");
});
}, a = function() {
n._ksReward.show().catch(function() {
o();
});
};
if (this._ksReward) {
e.GLog.log("显示快手激励视频");
o();
}
};
t.showNative = function(e) {
void 0 === e && (e = {});
this._ksBanner && this._ksBanner.show();
};
t.showBanner = function() {
this._ksBanner && this._ksBanner.show();
};
t.showInterstitial = function() {
var t = null;
ks.createInterstitialAd && (t = ks.createInterstitialAd({
adUnitId: this._adConfig.interstitialPosId
}));
t && t.show().catch(function(t) {
e.GLog.error(t);
});
};
t.closeNative = function() {
this._ksBanner && this._ksBanner.hide();
};
t.closeBanner = function() {
this._ksBanner && this._ksBanner.hide();
};
t.showSidebar = function(t, i) {
"kuaishou" == e.GSys.getPF() && "undefined" != typeof ks && ks.navigateToScene ? ks.navigateToScene({
scene: "sidebar",
success: function() {
t && t();
},
fail: function(t) {
e.GLog.log("快手 跳转侧边栏失败:", t);
i && i();
}
}) : i && i();
};
t.addShortcut = function(t, i) {
"kuaishou" == e.GSys.getPF() && "undefined" != typeof ks && ks.addShortcut ? ks.addShortcut({
success: function() {
t && t();
},
fail: function(t) {
e.GLog.log("快手 添加桌面快捷方式失败:", t);
i && i();
}
}) : i && i();
};
t.isFeedScene = function() {
if ("kuaishou" != e.GSys.getPF()) return !1;
var t = ks.getLaunchOptionsSync();
return !(!t.scene || "feed" !== t.scene);
};
t.isSidebarLaunch = function() {
if ("kuaishou" != e.GSys.getPF()) return !1;
var t = ks.getLaunchOptionsSync();
return !(!t.scene || "sidebar" !== t.scene);
};
t.isDesktopLaunch = function() {
if ("kuaishou" != e.GSys.getPF()) return !1;
var t = ks.getLaunchOptionsSync();
return !(!t.scene || "shortcut" !== t.scene && "desktop" !== t.scene);
};
t.reportScene = function(t) {
void 0 === t && (t = 7001);
"kuaishou" == e.GSys.getPF() && "function" == typeof ks.reportScene && ks.reportScene({
sceneId: t
});
};
t.getLaunchClickid = function() {
if ("kuaishou" != e.GSys.getPF()) return "";
var t = ks.getLaunchOptionsSync();
return t && t.query && t.query.clickid || "";
};
t.reportToKuaishou = function(t, i, n, o) {
e.GLog.log("[KuaiShou] reportToKuaishou 事件类型:", t, "clickid:", i);
if (i) {
var a = {
event_type: t,
context: {
ad: {
callback: i
}
},
timestamp: Date.now()
}, s = ks.getSystemInfoSync().platform.toLowerCase();
"ios" !== s && "android" !== s || (a.context.device = {
platform: s
});
if (void 0 !== n && n > 0) {
a.event_weight = n / 100;
a.properties = {
pay_amount: n
};
}
e.GLog.log("[KuaiShou] 回传请求体:", a);
ks.request({
url: "https://e.kuaishou.com/rest/api/v1/mini_game/report",
method: "POST",
header: {
"Content-Type": "application/json"
},
data: a,
success: function(t) {
e.GLog.log("[KuaiShou] 快手回传成功:", t);
o && o(!0, t);
},
fail: function(t) {
e.GLog.log("[KuaiShou] 快手回传失败:", t);
o && o(!1, t);
}
});
} else {
e.GLog.log("[KuaiShou] clickid 为空，跳过回传");
o && o(!1);
}
};
t.reportActive = function(t, i) {
e.GLog.log("[KuaiShou] reportActive 激活回传, clickid:", t);
this.reportToKuaishou("active", t, void 0, i);
};
t.reportActiveRegister = function(t, i) {
e.GLog.log("[KuaiShou] reportActiveRegister 注册回传, clickid:", t);
this.reportToKuaishou("active_register", t, void 0, i);
};
t.reportActivePay = function(t, i, n) {
e.GLog.log("[KuaiShou] reportActivePay 付费回传, clickid:", t, "金额(分):", i);
this.reportToKuaishou("active_pay", t, i, n);
};
t.start_record_time = 0;
t.end_record_time = 0;
t.record_file = "";
t._rewardAdCallback = null;
t._rewardAdFailCallback = null;
t._adConfig = {
rewardPosId: "",
nativePosId: "",
bannerPosId: "",
interstitialPosId: ""
};
t._ksReward = null;
t._ksBanner = null;
return t;
}();
e.GKuaiShou = t;
})(xfx || (xfx = {}));

(function(e) {
var t = function() {
function t() {}
t.init = function() {
cc.sys.isNative && e.GLog.log("[Native] platform init");
};
t.setAdConfig = function(e) {
this._adConfig = e;
};
t.showReward = function(t, i) {
e.GAd._rewardAdCallback = t;
e.GAd._rewardAdFailCallback = i;
cc.sys.isNative && e.GNativeHelper.showReward(this._adConfig.rewardPosId || "");
};
t.showNative = function(t, i, n) {
void 0 === t && (t = "");
void 0 === i && (i = {});
void 0 === n && (n = !1);
if (cc.sys.isNative) {
var o = t || this._adConfig.nativePosId || "";
o ? e.GNativeHelper.showNative(o) : e.GNativeHelper.showNative("");
}
};
t.showBanner = function() {
cc.sys.isNative && e.GNativeHelper.showBanner(this._adConfig.bannerPosId || "");
};
t.showInterstitial = function() {
cc.sys.isNative && e.GNativeHelper.showInterstitial(this._adConfig.interstitialPosId || "");
};
t.closeNative = function() {
cc.sys.isNative && e.GNativeHelper.closeNative();
};
t.closeBanner = function() {
cc.sys.isNative && e.GNativeHelper.closeBanner();
};
t._adConfig = {
rewardPosId: "",
nativePosId: "",
bannerPosId: "",
interstitialPosId: ""
};
return t;
}();
e.GNative = t;
})(xfx || (xfx = {}));

(function(e) {
var t = function() {
function t() {}
t.init = function(t, i, n) {
if ("qq" == e.GSys.getPF()) {
if (qq.getGameRecorderManager) {
qq.getGameRecorderManager().onStart(function() {
e.GLog.log("QQ 开始录屏");
t && t();
});
qq.getGameRecorderManager().onStop(function() {
e.GLog.log("QQ 停止录屏");
i && i();
});
qq.getGameRecorderManager().onError(function() {
e.GLog.log("QQ 录屏出错了");
n && n();
});
}
var o = qq.getLaunchOptionsSync();
e.GLog.log("launchOptions:", o);
}
};
t.setAdConfig = function(t) {
var i = this;
e.GLog.log("QQ广告参数设置");
this._adConfig = t;
if (this._adConfig.rewardPosId && qq.createRewardedVideoAd) {
this._wxReward = qq.createRewardedVideoAd({
adUnitId: this._adConfig.rewardPosId
});
this._wxReward.onError(function(t) {
e.GLog.log(t.errMsg);
});
var n = function(e) {
e && e.isEnded || void 0 === e ? i._rewardAdCallback() : i._rewardAdFailCallback();
};
this._wxReward.offClose(n);
this._wxReward.onClose(n);
this._wxReward.load();
}
if (this._adConfig.bannerPosId) {
var o = qq.getSystemInfoSync().windowWidth, a = qq.getSystemInfoSync().windowHeight, s = Math.max(o, 320);
this._wxBanner = qq.createBannerAd({
adUnitId: this._adConfig.bannerPosId,
adIntervals: 30,
style: {
left: 0,
top: a - 90,
width: s
}
});
this._wxBanner.onResize(function(t) {
e.GLog.log(t);
i._wxBanner.style.top = a - t.height;
e.GLog.log(i._wxBanner.style);
});
this._wxBanner.onError(function(t) {
e.GLog.log(t.errMsg);
});
}
this._adConfig.nativePosId && (o = qq.getSystemInfoSync().windowWidth, qq.getSystemInfoSync().windowHeight, 
s = Math.max(o, 320));
};
t.showAppBox = function(t) {
var i = this;
this.boxAd = qq.createAppBox({
adUnitId: t
});
this.boxAd.onError(function(t) {
e.GLog.log(t);
});
this.boxAd.load().then(function() {
i.boxAd.show();
});
};
t.closeAppBox = function() {
this.boxAd.destroy();
};
t.showReward = function(t, i) {
var n = this;
this._rewardAdCallback = t;
this._rewardAdFailCallback = i;
var o = function() {
n._wxReward.load().then(function() {
return a();
}).catch(function() {
e.GLog.log("激励视频 广告显示失败");
});
}, a = function() {
n._wxReward.show().catch(function() {
o();
});
};
this._wxReward && o();
};
t.showNative = function(t) {
void 0 === t && (t = {});
this._wxNative && this._wxNative.destroy();
this._wxNative = null;
this._wxNative = qq.createCustomAd({
adUnitId: this._adConfig.nativePosId,
adIntervals: 30,
style: t
});
this._wxNative.onError(function(t) {
e.GLog.log(t.errMsg);
});
this._wxNative.show();
};
t.showBanner = function() {
this._wxBanner && this._wxBanner.show();
};
t.showInterstitial = function() {
var t = null;
qq.createInterstitialAd && (t = qq.createInterstitialAd({
adUnitId: this._adConfig.interstitialPosId
}));
t && t.show().catch(function(t) {
e.GLog.error(t);
});
};
t.closeNative = function() {
this._wxNative && this._wxNative.hide();
};
t.closeBanner = function() {
this._wxBanner && this._wxBanner.hide();
};
t._rewardAdCallback = null;
t._rewardAdFailCallback = null;
t._showAdTime = 0;
t._adConfig = {
rewardPosId: "",
nativePosId: "",
bannerPosId: "",
interstitialPosId: ""
};
t._wxReward = null;
t._wxBanner = null;
t._wxNative = null;
t.boxAd = null;
return t;
}();
e.GQQ = t;
})(xfx || (xfx = {}));

(function(e) {
var t = function() {
function e() {}
e.openRep = function(e, t) {
this._openRepSuccessCb = t || null;
cc.sys.isNative ? cc.sys.os === cc.sys.OS_ANDROID && jsb.reflection.callStaticMethod("org/xfx/plugin/taptap/Channel", "openRep", "(Ljava/lang/String;Ljava/lang/String;)V", e, "xfx.GTaptap.jniOpenRepSuccess") : t && t({
code: 0,
msg: "success"
});
};
e.jniOpenRepSuccess = function(e) {
this._openRepSuccessCb && this._openRepSuccessCb(JSON.parse(e));
};
e._openRepSuccessCb = null;
return e;
}();
e.GTaptap = t;
})(xfx || (xfx = {}));

(function(e) {
var t = function() {
function t() {}
t.init = function() {
if (e.GSys.getPF() == cc.sys.VIVO_GAME) {
var t = qg.getSystemInfoSync();
e.GLog.log("Vivo systemInfo:", t);
}
};
t.setAdConfig = function(t) {
var i = this;
e.GLog.log("微信广告参数设置");
this._adConfig = t;
if (this._adConfig.rewardPosId) {
this._wxReward = qg.createRewardedVideoAd({
posId: this._adConfig.rewardPosId
});
this._wxReward.onError(function(t) {
e.GLog.log(t.errMsg);
});
var n = function(e) {
e && e.isEnded || void 0 === e ? i._rewardAdCallback() : i._rewardAdFailCallback();
};
this._wxReward.offClose(n);
this._wxReward.onClose(n);
this._wxReward.load();
}
if (this._adConfig.nativePosId) var o = qg.getSystemInfoSync().windowWidth, a = qg.getSystemInfoSync().windowHeight, s = Math.max(o, 320);
if (this._adConfig.bannerPosId) {
o = qg.getSystemInfoSync().windowWidth, a = qg.getSystemInfoSync().windowHeight, 
s = Math.max(o, 320);
this._wxBanner = qg.createBannerAd({
posId: this._adConfig.bannerPosId,
adIntervals: 30,
style: {
left: 0,
top: a - 90,
width: s
}
});
this._wxBanner.onError(function(t) {
e.GLog.log(t.errMsg);
});
}
};
t.showReward = function(t, i) {
var n = this;
this._rewardAdCallback = t;
this._rewardAdFailCallback = i;
var o = function() {
n._wxReward.load().then(function() {
return a();
}).catch(function() {
e.GLog.log("激励视频 广告显示失败");
});
}, a = function() {
n._wxReward.show().catch(function() {
o();
});
};
this._wxReward && o();
};
t.showNative = function(t, i, n) {
void 0 === t && (t = !1);
void 0 === i && (i = {});
t || (t = this._adConfig.nativePosId);
this._wxNative && this._wxNative.destroy();
this._wxNative = null;
this._wxNative = qg.createCustomAd({
adUnitId: t,
adIntervals: 30,
style: i
});
this._wxNative.onError(function(t) {
e.GLog.log(t.errMsg);
n && n();
});
this._wxNative.show();
setTimeout(function() {
e.GVivo.showNative(t, i, n);
}, 3e4);
};
t.showBanner = function() {
this._wxBanner && this._wxBanner.show();
};
t.showInterstitial = function() {
var t = null;
qg.createInterstitialAd && (t = qg.createInterstitialAd({
posId: this._adConfig.interstitialPosId
}));
t && t.show().catch(function(t) {
e.GLog.error(t);
});
};
t.closeNative = function() {
this._wxNative && this._wxNative.hide();
};
t.closeBanner = function() {
this._wxBanner && this._wxBanner.hide();
};
t.showBoxBanner = function(t) {
if (e.GSys.getPF() == cc.sys.VIVO_GAME) if (qg.createBoxBannerAd) {
this.boxBannerAd = qg.createBoxBannerAd({
posId: t
});
this.boxBannerAd.onError(function(t) {
e.GLog.log("盒子横幅广告加载失败", t);
});
this.boxBannerAd.show().then(function() {
e.GLog.log("show success");
});
} else e.GLog.log("暂不支持互推盒子相关 API");
};
t.closeBoxBanner = function() {
e.GSys.getPF() == cc.sys.VIVO_GAME && null != this.boxBannerAd && this.boxBannerAd.destroy();
};
t.showBoxPortalAd = function(t, i, n) {
if (e.GSys.getPF() == cc.sys.VIVO_GAME) if (qg.createBoxPortalAd) {
this.boxPortalAd = qg.createBoxPortalAd({
posId: t,
image: i,
marginTop: n
});
this.boxPortalAd.onError(function(t) {
e.GLog.log("盒子九宫格广告加载失败", t);
});
this.boxPortalAd.onClose(function() {
e.GLog.log("close");
this.boxPortalAd.isDestroyed || this.boxPortalAd.show();
});
this.boxPortalAd.show().then(function() {
e.GLog.log("show success");
});
} else e.GLog.log("暂不支持互推盒子相关 API");
};
t.closeBoxPortalAd = function() {
if (e.GSys.getPF() == cc.sys.VIVO_GAME && null != this.boxPortalAd) {
this.boxPortalAd.isDestroyed = !0;
this.boxPortalAd.destroy();
}
};
t._rewardAdCallback = null;
t._rewardAdFailCallback = null;
t._showAdTime = 0;
t._adConfig = {
rewardPosId: "",
nativePosId: "",
bannerPosId: "",
interstitialPosId: ""
};
t._wxReward = null;
t._wxBanner = null;
t._wxNative = null;
t.boxBannerAd = null;
t.boxPortalAd = null;
return t;
}();
e.GVivo = t;
})(xfx || (xfx = {}));

(function(e) {
var t = function() {
function t() {}
t.init = function() {
if (e.GSys.getPF() == cc.sys.WECHAT_GAME) {
var t = wx.getLaunchOptionsSync();
e.GLog.log("launchOptions:", t);
var i = e.GWeChat.getLaunchClickid();
i && e.GWeChat.reportRegister(i);
}
};
t.autoSize = function() {
var t = e.GSys.getSystemInfo().safeArea.top;
fgui.GRoot.inst.node.y -= t;
fgui.GRoot.inst.setSize(fgui.GRoot.inst.width, fgui.GRoot.inst.height - t);
};
t.setAdConfig = function(t) {
var i = this;
e.GLog.log("微信广告参数设置");
this._adConfig = t;
e.GLog.log(t);
if (this._adConfig.rewardPosId) {
this._wxReward = wx.createRewardedVideoAd({
adUnitId: this._adConfig.rewardPosId
});
this._wxReward.onError(function(t) {
e.GLog.log(t.errMsg);
});
var n = function(e) {
e && e.isEnded || void 0 === e ? i._rewardAdCallback() : i._rewardAdFailCallback();
};
this._wxReward.offClose(n);
this._wxReward.onClose(n);
this._wxReward.load();
}
if (this._adConfig.bannerPosId) {
var o = wx.getSystemInfoSync().windowWidth, a = wx.getSystemInfoSync().windowHeight, s = Math.max(o, 320);
this._wxBanner = wx.createBannerAd({
adUnitId: this._adConfig.bannerPosId,
adIntervals: 30,
style: {
left: 0,
top: a - 90,
width: s
}
});
this._wxBanner.onResize(function(t) {
e.GLog.log(t);
i._wxBanner.style.top = a - t.height;
e.GLog.log(i._wxBanner.style);
});
this._wxBanner.onError(function(t) {
e.GLog.log(t.errMsg);
});
}
this._adConfig.nativePosId && (o = wx.getSystemInfoSync().windowWidth, wx.getSystemInfoSync().windowHeight, 
s = Math.max(o, 320));
if (this._adConfig.interstitialPosId) {
this.interstitialAd = wx.createInterstitialAd({
adUnitId: this._adConfig.interstitialPosId
});
n = function() {
i.interstitialAd = wx.createInterstitialAd({
adUnitId: i._adConfig.interstitialPosId
});
};
this.interstitialAd.offClose(n);
this.interstitialAd.onClose(n);
}
};
t.showReward = function(t, i) {
var n = this;
this._rewardAdCallback = t;
this._rewardAdFailCallback = i;
var o = function() {
n._wxReward.load().then(function() {
return a();
}).catch(function() {
e.GLog.log("激励视频 广告显示失败");
});
}, a = function() {
n._wxReward.show().catch(function() {
o();
});
};
this._wxReward && o();
};
t.showNative = function(t) {
void 0 === t && (t = {});
this._wxNative && this._wxNative.destroy();
this._wxNative = null;
this._wxNative = wx.createCustomAd({
adUnitId: this._adConfig.nativePosId,
adIntervals: 30,
style: t
});
this._wxNative.onError(function(t) {
e.GLog.log(t.errMsg);
});
this._wxNative.show();
};
t.showBanner = function() {
this._wxBanner && this._wxBanner.show();
};
t.showInterstitial = function() {
var t = this;
this.interstitialAd && this.interstitialAd.show().catch(function(i) {
e.GLog.error(i);
t.interstitialAd = wx.createInterstitialAd({
adUnitId: t._adConfig.interstitialPosId
});
var n = function() {
t.interstitialAd = wx.createInterstitialAd({
adUnitId: t._adConfig.interstitialPosId
});
};
t.interstitialAd.offClose(n);
t.interstitialAd.onClose(n);
});
};
t.closeNative = function() {
this._wxNative && this._wxNative.hide();
};
t.closeBanner = function() {
this._wxBanner && this._wxBanner.hide();
};
t.getQueryString = function(t) {
return e.GHttp.getQueryString(t);
};
t.getLaunchClickid = function() {
e.GLog.log("[WeChat] 获取 clickid");
var t = wx.getLaunchOptionsSync();
e.GLog.log("[WeChat] 启动参数:", t);
var i = t.query || {};
e.GLog.log("[WeChat] 启动 query:", i);
var n = i.clickid || this.getQueryString("clickid") || "";
e.GLog.log("[WeChat] 获取到的 clickid:", n);
return n;
};
t.reportClickId = function(t, i) {
e.GLog.log("[WeChat] reportClickId:", t);
if (t) {
wx.reportAnalytics("clickid", {
clickid: t
});
e.GLog.log("[WeChat] clickid 回传成功");
i && i(!0);
} else {
e.GLog.log("[WeChat] clickid 为空，跳过回传");
i && i(!1);
}
};
t.reportRegister = function(t, i) {
e.GLog.log("[WeChat] reportRegister clickid:", t);
if (t) {
wx.reportAnalytics("register", {
clickid: t
});
e.GLog.log("[WeChat] 注册事件回传成功");
i && i(!0);
} else {
e.GLog.log("[WeChat] clickid 为空，跳过回传");
i && i(!1);
}
};
t.reportToByteDance = function(t, i, n, o) {
e.GLog.log("[WeChat] reportToByteDance 事件类型:", t, "clickid:", i);
if (i) {
var a = wx.getSystemInfoSync().platform.toLowerCase(), s = {
event_type: t,
context: {
ad: {
callback: i
}
},
timestamp: Date.now()
};
"ios" !== a && "android" !== a || (s.context.device = {
platform: a
});
if (void 0 !== n && n > 0) {
s.event_weight = n / 100;
s.properties = {
pay_amount: n
};
}
e.GLog.log("[WeChat] 回传请求体:", s);
wx.request({
url: "https://analytics.oceanengine.com/api/v2/conversion",
method: "POST",
header: {
"Content-Type": "application/json"
},
data: s,
success: function(t) {
e.GLog.log("[WeChat] 字节回传成功:", t);
o && o(!0, t);
},
fail: function(t) {
e.GLog.log("[WeChat] 字节回传失败:", t);
o && o(!1, t);
}
});
} else {
e.GLog.log("[WeChat] clickid 为空，跳过回传");
o && o(!1);
}
};
t.reportActive = function(t, i) {
e.GLog.log("[WeChat] reportActive 激活回传, clickid:", t);
this.reportToByteDance("active", t, void 0, i);
};
t.reportActiveRegister = function(t, i) {
e.GLog.log("[WeChat] reportActiveRegister 注册回传, clickid:", t);
this.reportToByteDance("active_register", t, void 0, i);
};
t.reportActivePay = function(t, i, n) {
e.GLog.log("[WeChat] reportActivePay 付费回传, clickid:", t, "金额(分):", i);
this.reportToByteDance("active_pay", t, i, n);
};
t._rewardAdCallback = null;
t._rewardAdFailCallback = null;
t._showAdTime = 0;
t._adConfig = {
rewardPosId: "",
nativePosId: "",
bannerPosId: "",
interstitialPosId: ""
};
t._wxReward = null;
t._wxBanner = null;
t._wxNative = null;
t.interstitialAd = null;
return t;
}();
e.GWeChat = t;
})(xfx || (xfx = {}));

(function(e) {
var t = function() {
function t() {}
t.init = function(t, i) {
e.GLog.log("[YFYGamer] init 开始执行, game_code:", t);
if ("undefined" != typeof YFYSDK) {
YFYSDK.init({
game_code: t,
game_app_key: i
});
e.GLog.log("[YFYGamer] YFYSDK.init 调用完成");
} else e.GLog.log("[YFYGamer] YFYSDK 不可用，跳过初始化");
};
t.setAdConfig = function(t) {
var i = this;
e.GLog.log("[YFYGamer] setAdConfig 开始执行");
this._adConfig = t;
e.GLog.log("[YFYGamer] 广告配置已保存:", this._adConfig);
if ("undefined" != typeof YFYSDK) {
YFYSDK.PLAYADVIDEOCALLBACK = function(t) {
e.GLog.log("[YFYGamer] 广告回调:", t);
switch (t.action) {
case "onAdVideoShow":
e.GLog.log("[YFYGamer] 广告视频开始播放");
break;

case "onAdVideoClose":
if ("success" === t.status) {
e.GLog.log("[YFYGamer] 播放完成，获得奖励");
i._rewardAdCallback && i._rewardAdCallback();
} else if ("error" === t.status) {
e.GLog.log("[YFYGamer] 广告关闭，未获得奖励");
i._rewardAdFailCallback && i._rewardAdFailCallback();
}
}
};
e.GLog.log("[YFYGamer] 已注册 PLAYADVIDEOCALLBACK");
}
e.GLog.log("[YFYGamer] setAdConfig 执行完成");
};
t.showReward = function(t, i) {
e.GLog.log("[YFYGamer] showReward 开始执行");
this._rewardAdCallback = t;
this._rewardAdFailCallback = i;
if ("undefined" != typeof YFYSDK) {
YFYSDK.SDKAPI({
method: "playAdVideo",
data: {
ad_pos_id: this._adConfig.rewardPosId || "",
extra: ""
}
});
e.GLog.log("[YFYGamer] 已调用 playAdVideo");
} else {
e.GLog.log("[YFYGamer] YFYSDK 不可用，触发失败回调");
i && i();
}
};
t.showNative = function(t) {
void 0 === t && (t = {});
e.GLog.log("[YFYGamer] showNative (不支持，降级处理)");
};
t.showBanner = function() {
e.GLog.log("[YFYGamer] showBanner (不支持，降级处理)");
};
t.showInterstitial = function() {
e.GLog.log("[YFYGamer] showInterstitial (不支持，降级处理)");
};
t.closeNative = function() {
e.GLog.log("[YFYGamer] closeNative (不支持，降级处理)");
};
t.closeBanner = function() {
e.GLog.log("[YFYGamer] closeBanner (不支持，降级处理)");
};
t.pay = function(t) {
e.GLog.log("[YFYGamer] pay 开始执行");
if ("undefined" != typeof YFYSDK) {
YFYSDK.SDKAPI({
method: "pay",
data: t
});
e.GLog.log("[YFYGamer] 已调用 pay");
} else e.GLog.log("[YFYGamer] YFYSDK 不可用");
};
t.submitExtraData = function(t) {
e.GLog.log("[YFYGamer] submitExtraData 开始执行");
if ("undefined" != typeof YFYSDK) {
YFYSDK.SDKAPI({
method: "submitExtraData",
data: t
});
e.GLog.log("[YFYGamer] 已调用 submitExtraData, dataType:", t.dataType);
} else e.GLog.log("[YFYGamer] YFYSDK 不可用");
};
t.getLoginParams = function() {
e.GLog.log("[YFYGamer] getLoginParams 开始执行");
var t = "undefined" != typeof window && window.location ? window.location.search : "", i = {};
if (t) for (var n = 0, o = t.substring(1).split("&"); n < o.length; n++) {
var a = o[n].split("="), s = a[0], c = a[1];
s && (i[decodeURIComponent(s)] = c ? decodeURIComponent(c) : "");
}
var r = {
fuse_uid: i.fuse_uid || "",
fuse_token: i.fuse_token || "",
fuse_passport: i.fuse_passport || "",
game_code: i.game_code || "",
app_key: i.app_key || "",
channel_code: i.channel_code || ""
};
e.GLog.log("[YFYGamer] 登录参数:", r);
return r;
};
t.channelApi = function(t, i, n) {
void 0 === i && (i = {});
void 0 === n && (n = {});
e.GLog.log("[YFYGamer] channelApi 开始执行, apiType:", t);
if ("undefined" != typeof YFYSDK) {
var o = Object.assign({
api_type: t,
api_data: i
}, n);
YFYSDK.SDKAPI({
method: "sdkChannelApi",
data: o
});
e.GLog.log("[YFYGamer] 已调用 sdkChannelApi");
} else e.GLog.log("[YFYGamer] YFYSDK 不可用");
};
t.realname = function() {
e.GLog.log("[YFYGamer] realname 开始执行");
if ("undefined" != typeof YFYSDK) {
YFYSDK.SDKAPI({
method: "realname"
});
e.GLog.log("[YFYGamer] 已调用 realname");
} else e.GLog.log("[YFYGamer] YFYSDK 不可用");
};
t.switchAccount = function() {
e.GLog.log("[YFYGamer] switchAccount 开始执行");
if ("undefined" != typeof YFYSDK) {
YFYSDK.SDKAPI({
method: "switchAccount",
data: {}
});
e.GLog.log("[YFYGamer] 已调用 switchAccount");
} else e.GLog.log("[YFYGamer] YFYSDK 不可用");
};
t.qqClub = function(t, i) {
e.GLog.log("[YFYGamer] qqClub 开始执行");
if ("undefined" != typeof YFYSDK) {
YFYSDK.SDKAPI({
method: "QQClub",
data: {
qq: t,
keyid: i
}
});
e.GLog.log("[YFYGamer] 已调用 QQClub");
} else e.GLog.log("[YFYGamer] YFYSDK 不可用");
};
t.openAppBrowser = function(t) {
e.GLog.log("[YFYGamer] openAppBrowser 开始执行, url:", t);
if ("undefined" != typeof YFYSDK) {
YFYSDK.SDKAPI({
method: "openAppBrowser",
data: {
url: t
}
});
e.GLog.log("[YFYGamer] 已调用 openAppBrowser");
} else e.GLog.log("[YFYGamer] YFYSDK 不可用");
};
t._rewardAdCallback = null;
t._rewardAdFailCallback = null;
t._adConfig = {
rewardPosId: "",
nativePosId: "",
bannerPosId: "",
interstitialPosId: ""
};
return t;
}();
e.YFYGamer = t;
})(xfx || (xfx = {}));

(function(e) {
var t = function() {
function t() {}
t.getSign = function(e) {
var t = "";
Object.keys(e).forEach(function(i) {
t = t + i + "=" + e[i] + "&";
});
t = t.substr(0, t.length - 1);
return md5(t + "xfxgame123!@#");
};
t.pay = function(t, i, n, o, a, s) {
var c = {
appid: e.appid,
udid: t,
amount: i,
order_id: n,
product_id: o,
product_name: a,
pf: e.GSys.getPF()
}, r = this.getSign(c);
c.sign = r;
var l = this.host + "/submitCharge.php";
e.GHttp.post({
url: l,
data: c,
success: function(e) {
s && s(e);
}
});
};
t.createRole = function() {
var t = {
appid: e.appid,
udid: udid,
pf: e.GSys.getPF()
}, i = this.getSign(t);
t.sign = i;
var n = this.host + "/createRole.php";
e.GHttp.post({
url: n,
data: t,
success: function(e) {
callback && callback(e);
}
});
};
t.login = function(e, t) {
void 0 === t && (t = !1);
t && t();
};
t.host = "https://saas.minigame.xfxgame.com";
return t;
}();
e.GSaas = t;
})(xfx || (xfx = {}));

(function(e) {
var t = function() {
function t() {}
t.init = function(t) {
this.soundVolume = this.getSound() ? 1 : 0;
e.GAudio._audioSource = t;
};
t.playMusic = function(e, t) {
cc.resources.load(e, cc.AudioClip, null, function(e, i) {
cc.audioEngine.playMusic(i, t);
});
};
t.playEffect = function(e, t) {
cc.audioEngine.getEffectsVolume();
cc.loader.loadRes("sound/" + e, cc.AudioClip, function(e, i) {
var n = cc.audioEngine.playEffect(i, !1);
t && cc.audioEngine.setFinishCallback(n, t);
});
};
t.setMusicVolume = function(e) {
cc.audioEngine.setMusicVolume(e);
};
t.setEffectVolume = function(e) {
cc.audioEngine.setEffectsVolume(e);
};
t.openMusic = function() {
this.setMusicVolume(1);
e.GStorage.set("music", "true");
};
t.closeMusic = function() {
this.setMusicVolume(0);
e.GStorage.set("music", "false");
};
t.openSound = function() {
this.setEffectVolume(1);
e.GStorage.set("sound", "true");
};
t.closeSound = function() {
this.setEffectVolume(0);
e.GStorage.set("sound", "false");
};
t.getMusic = function() {
var t = e.GStorage.get("music");
return 0 != t && "false" != t;
};
t.getSound = function() {
var t = e.GStorage.get("sound");
return 0 != t && "false" != t;
};
return t;
}();
e.GAudio = t;
})(xfx || (xfx = {}));

(function(e) {
var t = function() {
function t() {}
t.save = function() {
e.GStorage.set("xfxsdk_data", this._data);
};
t.init = function() {
this._data = e.GStorage.get("xfxsdk_data");
this._data && 0 !== this._data.length || (this._data = []);
};
t.set = function(e, t) {
this._data[e] = t;
this.save();
};
t.get = function(e) {
return this._data[e];
};
t.has = function(e) {
return Object.keys(this._data).indexOf(e) >= 0;
};
t.clearKv = function(e) {
if (!(Object.keys(this._data).indexOf(e) < 0)) {
this._data.splice(Object.keys(this._data).indexOf(e), 1);
this.save();
}
};
t.clearAll = function() {
this._data = [];
this.save();
};
t._data = [];
return t;
}();
e.GData = t;
})(xfx || (xfx = {}));

(function(e) {
var t = function() {
function t() {}
t.unitFormat = function(e) {
return (e = parseInt(e)) >= 0 && e < 10 ? "0" + e : "" + e;
};
t.secToTime = function(e) {
var t = null, i = 0, n = 0;
if (e <= 0) return "00:00:00";
var o = e / 60;
if (o < 60) {
n = e % 60;
t = this.unitFormat(i) + ":" + this.unitFormat(o) + ":" + this.unitFormat(n);
} else {
n = e - 3600 * (i = parseInt(o / 60)) - 60 * (o = parseInt(o % 60));
t = this.unitFormat(i) + ":" + this.unitFormat(o) + ":" + this.unitFormat(n);
}
return t;
};
t.secToTimeMS = function(e) {
var t = null, i = 0;
if (e <= 0) return "00:00:00";
var n = e / 60;
if (n < 60) {
i = e % 60;
t = this.unitFormat(n) + ":" + this.unitFormat(i);
} else {
i = e - 3600 * parseInt(n / 60) - 60 * (n = parseInt(n % 60));
t = this.unitFormat(n) + ":" + this.unitFormat(i);
}
return t;
};
t.secToTimeWithDaynoSec = function(e) {
var t = null, i = 0, n = 0, o = 0;
if (e <= 0) return "00:00";
var a = e / 60;
if (a < 60) {
o = e % 60;
t = this.unitFormat(a) + ":" + this.unitFormat(o);
} else {
o = e - 3600 * (n = parseInt(a / 60)) - 60 * (a = parseInt(a % 60));
if (n > 24) {
i = parseInt(n / 24);
n %= 24;
}
t = i > 0 ? i + "天" + this.unitFormat(n) + "小时" + this.unitFormat(a) + "分" : this.unitFormat(n) + "小时" + this.unitFormat(a) + "分";
}
return t;
};
t.secToTimeWithDay = function(e) {
var t = null, i = 0, n = 0, o = 0;
if (e <= 0) return "00:00";
var a = e / 60;
if (a < 60) {
o = e % 60;
t = this.unitFormat(a) + ":" + this.unitFormat(o);
} else {
o = e - 3600 * (n = parseInt(a / 60)) - 60 * (a = parseInt(a % 60));
if (n > 24) {
i = parseInt(n / 24);
n %= 24;
}
t = i > 0 ? i + "天" + this.unitFormat(n) + "小时" + this.unitFormat(a) + "分" + this.unitFormat(o) + "秒" : this.unitFormat(n) + "小时" + this.unitFormat(a) + "分" + this.unitFormat(o) + "秒";
}
return t;
};
t.formatDate = function(e, t) {
var i = {
"M+": e.getMonth() + 1,
"d+": e.getDate(),
"h+": e.getHours(),
"m+": e.getMinutes(),
"s+": e.getSeconds(),
"q+": Math.floor((e.getMonth() + 3) / 3),
S: e.getMilliseconds()
};
/(y+)/.test(t) && (t = t.replace(RegExp.$1, (e.getFullYear() + "").substr(4 - RegExp.$1.length)));
for (var n in i) new RegExp("(" + n + ")").test(t) && (t = t.replace(RegExp.$1, 1 == RegExp.$1.length ? i[n] : ("00" + i[n]).substr(("" + i[n]).length)));
return t;
};
t.localTime = function() {
return Date.parse(new Date()) / 1e3;
};
t.getServerTime = function(t) {
cc.sys.isBrowser ? t(Date.parse(new Date()) / 1e3) : e.GHttp.get({
url: "https://acs.m.taobao.com/gw/mtop.common.getTimestamp/",
success: function(e) {
var i = JSON.parse(e);
t && t(i.data.t / 1e3);
},
fail: function() {}
});
};
return t;
}();
e.GDateTime = t;
})(xfx || (xfx = {}));

(function(e) {
var t = function() {
function t() {}
t.closeWebView = function(t) {
void 0 === t && (t = "");
e.GLog.log("[GJsHelper] closeWebView");
window.JsHelper && window.JsHelper.closeWebView(t);
};
t.showNative = function(t) {
void 0 === t && (t = "");
e.GLog.log("[GJsHelper] showNative");
window.JsHelper && window.JsHelper.showNative(t);
};
t.closeNative = function() {
e.GLog.log("[GJsHelper] closeNative");
window.JsHelper && window.JsHelper.closeNative();
};
t.showBanner = function(t) {
void 0 === t && (t = "");
e.GLog.log("[GJsHelper] showBanner");
window.JsHelper && window.JsHelper.showBanner(t);
};
t.closeBanner = function() {
e.GLog.log("[GJsHelper] closeBanner");
window.JsHelper && window.JsHelper.closeBanner();
};
t.showReward = function(t, i, n) {
e.GLog.log("[GJsHelper] showReward");
window.jsRewardCallback = i;
window.jsRewardFailCallback = n;
window.JsHelper && window.JsHelper.showReward(t);
};
t.showInterstitial = function(t) {
void 0 === t && (t = "");
e.GLog.log("[GJsHelper] showInterstitial");
window.JsHelper && window.JsHelper.showInterstitial(t);
};
t.openPrivacy = function() {
window.JsHelper && window.JsHelper.openPrivacy();
};
t.postMessage = function(e) {
window.JsHelper && window.JsHelper.postMessage(e);
};
t._rewardAdCallback = null;
return t;
}();
e.GJsHelper = t;
})(xfx || (xfx = {}));

(function(e) {
var t = function() {
function t() {}
t.save = function() {
e.GStorage.set("xfxsdk_kv", this._data);
};
t.init = function() {
this._data = e.GStorage.get("xfxsdk_kv");
0 == this._data && (this._data = []);
};
t.resetToday = function() {
this._data.filter(function(e) {
e.today = 0;
});
this.save();
};
t.setKv = function(e, t) {
void 0 === t && (t = 1);
this._data.filter(function(t) {
return t.key == e;
}).length > 0 ? this._data.filter(function(i) {
if (i.key == e) {
i.count = t;
i.today = t;
}
}) : this._data.push({
key: e,
count: t,
today: t
});
this.save();
};
t.addKv = function(e, t) {
void 0 === t && (t = 1);
this._data.filter(function(t) {
return t.key == e;
}).length > 0 ? this._data.filter(function(i) {
if (i.key == e) {
i.count = parseInt(i.count) + parseInt(t);
i.today = parseInt(i.today) + parseInt(t);
}
}) : this._data.push({
key: e,
count: t,
today: t
});
this.save();
};
t.getKv = function(e) {
var t = this._data.filter(function(t) {
return t.key == e;
});
return 0 == t.length ? {
key: e,
count: 0,
today: 0
} : t[0];
};
t.clearKv = function(e) {
for (var t = 0; t < this._data.length; t++) if (this._data[t].key == e) {
this._data.splice(t, 1);
this.save();
return;
}
};
t.has = function(e) {
return this._data.find(function(t) {
return t.key == e;
});
};
t.clearAll = function() {
this._data = [];
this.save();
};
return t;
}();
e.GKv = t;
})(xfx || (xfx = {}));

(function(e) {
var t = function() {
function e() {}
e.log = function() {
for (var e = [], t = 0; t < arguments.length; t++) e[t] = arguments[t];
};
e.warn = function() {
for (var e = [], t = 0; t < arguments.length; t++) e[t] = arguments[t];
};
e.error = function() {
for (var e = [], t = 0; t < arguments.length; t++) e[t] = arguments[t];
};
e.info = function() {
for (var e = [], t = 0; t < arguments.length; t++) e[t] = arguments[t];
};
return e;
}();
e.GLog = t;
})(xfx || (xfx = {}));

(function(e) {
var t = function() {
function t() {}
t.prototype.miniUpdate = function(t) {
if ("qq" == e.GSys.getPF()) {
var i = qq.getUpdateManager();
i.onUpdateReady(function() {
qq.showModal({
title: "更新提示",
content: "新版本已经准备好，是否重启应用？",
success: function(e) {
e.confirm && i.applyUpdate();
}
});
});
i.onUpdateFailed(function() {});
t();
}
if (e.GSys.getPF() == cc.sys.BYTEDANCE_GAME) {
var n = tt.getUpdateManager();
n.onCheckForUpdate(function(t) {
e.GLog.log("onCheckForUpdate", t.hasUpdate);
t.hasUpdate && tt.showToast({
title: "即将有更新请留意"
});
});
n.onUpdateReady(function() {
tt.showModal({
title: "更新提示",
content: "新版本已经准备好，是否立即使用？",
success: function(e) {
e.confirm ? n.applyUpdate() : tt.showToast({
icon: "none",
title: "更新失败，请重启小游戏"
});
}
});
});
n.onUpdateFailed(function() {
tt.showToast({
title: "更新失败，下次启动继续..."
});
});
t();
}
if (e.GSys.getPF() == cc.sys.WECHAT_GAME) {
var o = wx.getUpdateManager();
o.onCheckForUpdate(function(t) {
e.GLog.log(t.hasUpdate);
});
o.onUpdateReady(function() {
wx.showModal({
title: "更新提示",
content: "新版本已经准备好，是否重启应用？",
success: function(e) {
e.confirm && o.applyUpdate();
}
});
});
o.onUpdateFailed(function() {});
t();
}
};
return t;
}();
e.GMiniGame = t;
})(xfx || (xfx = {}));

(function(e) {
var t = function() {
function t() {}
t.getPF = function() {
if (cc.sys.os === cc.sys.OS_ANDROID) return jsb.reflection.callStaticMethod("org/xfx/sdk/Helper/SdkHelper", "JS_getPF", "()Ljava/lang/String;");
if (cc.sys.os === cc.sys.OS_IOS) return jsb.reflection.callStaticMethod("RootViewController", "JS_getPF");
if ("OpenHarmony" === cc.sys.os) {
e.GLog.log("OpenHarmony callStaticMethod");
return jsb.reflection.callStaticMethod(!0, "libharmony", "JS_getPF", JSON.stringify("{}"));
}
};
t.getChannel = function() {
return cc.sys.os === cc.sys.OS_ANDROID ? jsb.reflection.callStaticMethod("org/xfx/sdk/Helper/SdkHelper", "JS_getChannel", "()Ljava/lang/String;") : cc.sys.os === cc.sys.OS_IOS ? jsb.reflection.callStaticMethod("RootViewController", "JS_getChannel") : "OpenHarmony" === cc.sys.os ? jsb.reflection.callStaticMethod(!0, "libharmony", "JS_getChannel", JSON.stringify("{}")) : void 0;
};
t.getAdSupport = function() {
if (cc.sys.isNative) {
if (cc.sys.os === cc.sys.OS_ANDROID) return jsb.reflection.callStaticMethod("org/xfx/sdk/Helper/SdkHelper", "JS_getAdSupport", "()Ljava/lang/String;");
if (cc.sys.os === cc.sys.OS_IOS) return jsb.reflection.callStaticMethod("RootViewController", "JS_getAdSupport");
}
};
t.getPaySupport = function() {
if (cc.sys.isNative) {
if (cc.sys.os === cc.sys.OS_ANDROID) return jsb.reflection.callStaticMethod("org/xfx/sdk/Helper/SdkHelper", "JS_getPaySupport", "()Ljava/lang/String;");
if (cc.sys.os === cc.sys.OS_IOS) return jsb.reflection.callStaticMethod("RootViewController", "JS_getPaySupport");
}
};
t.getVersionCode = function() {
if ("undefined" != typeof jsb) {
if (cc.sys.os === cc.sys.OS_ANDROID) return jsb.reflection.callStaticMethod("org/xfx/sdk/Helper/SdkHelper", "JS_getVersionCode", "()I");
if (cc.sys.os === cc.sys.OS_IOS) return jsb.reflection.callStaticMethod("RootViewController", "JS_getVersionCode");
}
};
t.getVersionName = function() {
if ("undefined" != typeof jsb) {
if (cc.sys.os === cc.sys.OS_ANDROID) return jsb.reflection.callStaticMethod("org/xfx/sdk/Helper/SdkHelper", "JS_getVersionName", "()Ljava/lang/String;");
if (cc.sys.os === cc.sys.OS_IOS) return jsb.reflection.callStaticMethod("RootViewController", "JS_getVersionName");
}
return "1.0.0.0";
};
t.getUniqueId = function() {
if ("undefined" != typeof jsb) {
if (cc.sys.os === cc.sys.OS_ANDROID) return jsb.reflection.callStaticMethod("org/xfx/sdk/Helper/SdkHelper", "JS_getUniqueId", "()Ljava/lang/String;");
if (cc.sys.os === cc.sys.OS_IOS) return jsb.reflection.callStaticMethod("RootViewController", "JS_getUniqueId");
}
return "999999999";
};
t.initAd = function(e) {
if (cc.sys.isNative) {
cc.sys.os === cc.sys.OS_ANDROID && jsb.reflection.callStaticMethod("org/xfx/sdk/Helper/SdkHelper", "JS_initAd", "(Ljava/lang/String;)V", e);
cc.sys.os === cc.sys.OS_IOS && jsb.reflection.callStaticMethod("RootViewController", "JS_initAd:", e);
}
};
t.shareImage = function(e) {
cc.sys.os === cc.sys.OS_ANDROID && jsb.reflection.callStaticMethod("org/xfx/sdk/Helper/SdkHelper", "JS_shareImage", "(Ljava/lang/String;)V", e);
cc.sys.os === cc.sys.OS_IOS && jsb.reflection.callStaticMethod("RootViewController", "JS_shareImage:", e);
};
t.saveToAlbum = function(e) {
cc.sys.os == cc.sys.OS_ANDROID && jsb.reflection.callStaticMethod("org/xfx/sdk/Helper/SdkHelper", "JS_saveToAlbum", "(Ljava/lang/String;Ljava/lang/String;)V", jsb.fileUtils.getWritablePath(), e);
cc.sys.os === cc.sys.OS_IOS && jsb.reflection.callStaticMethod("RootViewController", "JS_saveToAlbum:", e);
};
t.login = function(e) {
cc.sys.os === cc.sys.OS_ANDROID && jsb.reflection.callStaticMethod("org/xfx/sdk/Helper/SdkHelper", "JS_login", "(Ljava/lang/String;)V", e);
cc.sys.os === cc.sys.OS_IOS && jsb.reflection.callStaticMethod("RootViewController", "JS_login:", e);
if ("OpenHarmony" === cc.sys.os) return jsb.reflection.callStaticMethod(!0, "libharmony", "JS_login", e);
};
t.showReward = function(e) {
if (cc.sys.isNative) {
cc.sys.os === cc.sys.OS_ANDROID && jsb.reflection.callStaticMethod("org/xfx/sdk/Helper/SdkHelper", "JS_showReward", "(Ljava/lang/String;)V", e);
cc.sys.os === cc.sys.OS_IOS && jsb.reflection.callStaticMethod("RootViewController", "JS_showReward:", e);
return "OpenHarmony" === cc.sys.os ? jsb.reflection.callStaticMethod(!0, "libharmony", "JS_showReward", e) : void 0;
}
};
t.showNative = function(e) {
if (cc.sys.isNative) {
cc.sys.os === cc.sys.OS_ANDROID && jsb.reflection.callStaticMethod("org/xfx/sdk/Helper/SdkHelper", "JS_showNative", "(Ljava/lang/String;)V", e);
cc.sys.os === cc.sys.OS_IOS && jsb.reflection.callStaticMethod("RootViewController", "JS_showNative:", e);
}
};
t.showNativeVideo = function(e) {
if (cc.sys.isNative) {
cc.sys.os === cc.sys.OS_ANDROID && jsb.reflection.callStaticMethod("org/xfx/sdk/Helper/SdkHelper", "JS_showNativeVideo", "(Ljava/lang/String;)V", e);
cc.sys.os === cc.sys.OS_IOS && jsb.reflection.callStaticMethod("RootViewController", "JS_showNativeVideo:", e);
}
};
t.showNativeImageText = function(e) {
if (cc.sys.isNative) {
cc.sys.os === cc.sys.OS_ANDROID && jsb.reflection.callStaticMethod("org/xfx/sdk/Helper/SdkHelper", "JS_showNativeImageText", "(Ljava/lang/String;)V", e);
cc.sys.os === cc.sys.OS_IOS && jsb.reflection.callStaticMethod("RootViewController", "JS_showNativeImageText:", e);
}
};
t.showScreenVideo = function(e) {
if (cc.sys.isNative) {
cc.sys.os === cc.sys.OS_ANDROID && jsb.reflection.callStaticMethod("org/xfx/sdk/Helper/SdkHelper", "JS_showScreenVideo", "(Ljava/lang/String;)V", e);
cc.sys.os === cc.sys.OS_IOS && jsb.reflection.callStaticMethod("RootViewController", "JS_showScreenVideo:", e);
}
};
t.showBanner = function(e) {
if (cc.sys.isNative) {
cc.sys.os === cc.sys.OS_ANDROID && jsb.reflection.callStaticMethod("org/xfx/sdk/Helper/SdkHelper", "JS_showBanner", "(Ljava/lang/String;)V", e);
cc.sys.os === cc.sys.OS_IOS && jsb.reflection.callStaticMethod("RootViewController", "JS_showBanner:", e);
}
};
t.showTopBanner = function(e) {
if (cc.sys.isNative) {
cc.sys.os === cc.sys.OS_ANDROID && jsb.reflection.callStaticMethod("org/xfx/sdk/Helper/SdkHelper", "JS_showTopBanner", "(Ljava/lang/String;)V", e);
cc.sys.os === cc.sys.OS_IOS && jsb.reflection.callStaticMethod("RootViewController", "JS_showTopBanner:", e);
}
};
t.showInterstitial = function(e) {
if (cc.sys.isNative) {
cc.sys.os === cc.sys.OS_ANDROID && jsb.reflection.callStaticMethod("org/xfx/sdk/Helper/SdkHelper", "JS_showInterstitial", "(Ljava/lang/String;)V", e);
cc.sys.os === cc.sys.OS_IOS && jsb.reflection.callStaticMethod("RootViewController", "JS_showInterstitial:", e);
}
};
t.closeNative = function() {
if (cc.sys.isNative) {
cc.sys.os === cc.sys.OS_ANDROID && jsb.reflection.callStaticMethod("org/xfx/sdk/Helper/SdkHelper", "JS_closeNative", "()V");
cc.sys.os === cc.sys.OS_IOS && jsb.reflection.callStaticMethod("RootViewController", "JS_closeNative");
}
};
t.closeBanner = function() {
if (cc.sys.isNative) {
cc.sys.os === cc.sys.OS_ANDROID && jsb.reflection.callStaticMethod("org/xfx/sdk/Helper/SdkHelper", "JS_closeBanner", "()V");
cc.sys.os === cc.sys.OS_IOS && jsb.reflection.callStaticMethod("RootViewController", "JS_closeBanner");
}
};
t.openPrivacy = function() {
if (cc.sys.isNative) {
cc.sys.os === cc.sys.OS_ANDROID && jsb.reflection.callStaticMethod("org/xfx/sdk/Helper/SdkHelper", "JS_openPrivacy", "()V");
cc.sys.os === cc.sys.OS_IOS && jsb.reflection.callStaticMethod("RootViewController", "JS_openPrivacy");
}
};
t.openOppoMoreGame = function() {
cc.sys.isNative && cc.sys.os === cc.sys.OS_ANDROID && jsb.reflection.callStaticMethod("org/xfx/oppo/Plugin", "openOppoGame", "()V");
};
t.openWebView = function(e) {
if (cc.sys.isNative) {
cc.sys.os === cc.sys.OS_ANDROID && jsb.reflection.callStaticMethod("org/xfx/sdk/Helper/SdkHelper", "JS_openWebView", "(Ljava/lang/String;)V", e);
cc.sys.os === cc.sys.OS_IOS && jsb.reflection.callStaticMethod("RootViewController", "JS_openWebView:", e);
}
};
t.closeWebView = function() {
if (cc.sys.isNative) {
cc.sys.os === cc.sys.OS_ANDROID && jsb.reflection.callStaticMethod("org/xfx/sdk/Helper/SdkHelper", "JS_closeWebView", "()V");
cc.sys.os === cc.sys.OS_IOS && jsb.reflection.callStaticMethod("RootViewController", "JS_closeWebView");
}
};
t.sdkLogin = function() {
if (cc.sys.isNative) {
cc.sys.os === cc.sys.OS_ANDROID && jsb.reflection.callStaticMethod("org/xfx/sdk/Helper/SdkHelper", "JS_sdkLogin", "()V");
cc.sys.os === cc.sys.OS_IOS && jsb.reflection.callStaticMethod("RootViewController", "JS_sdkLogin");
}
};
t.sendEmail = function(e) {
if (cc.sys.isNative) {
cc.sys.os === cc.sys.OS_ANDROID && jsb.reflection.callStaticMethod("org/xfx/sdk/Helper/SdkHelper", "JS_email", "(Ljava/lang/String;)V", e);
cc.sys.os === cc.sys.OS_IOS && jsb.reflection.callStaticMethod("RootViewController", "JS_email:", e);
}
};
t.share = function() {
if (cc.sys.isNative) {
cc.sys.os === cc.sys.OS_ANDROID && jsb.reflection.callStaticMethod("org/xfx/sdk/Helper/SdkHelper", "JS_share", "()V");
cc.sys.os === cc.sys.OS_IOS && jsb.reflection.callStaticMethod("RootViewController", "JS_share");
}
};
t.getElapsedTime = function() {
if (cc.sys.isNative) {
if (cc.sys.os === cc.sys.OS_ANDROID) return jsb.reflection.callStaticMethod("org/xfx/sdk/Helper/SdkHelper", "JS_getElapsedRealtime", "()J");
if (cc.sys.os === cc.sys.OS_IOS) return jsb.reflection.callStaticMethod("RootViewController", "JS_getElapsedRealtime");
}
};
t.postException = function(e) {
if (cc.sys.isNative) {
cc.sys.os === cc.sys.OS_ANDROID && jsb.reflection.callStaticMethod("org/xfx/sdk/Helper/SdkHelper", "postException", "(Ljava/lang/String;)V", e);
cc.sys.os === cc.sys.OS_IOS && jsb.reflection.callStaticMethod("RootViewController", "postException:", e);
}
};
t.openUrl = function(e) {
if (cc.sys.isNative) {
cc.sys.os === cc.sys.OS_ANDROID && jsb.reflection.callStaticMethod("org/xfx/sdk/Helper/SdkHelper", "JS_openUrl", "(Ljava/lang/String;)V", e);
cc.sys.os === cc.sys.OS_IOS && jsb.reflection.callStaticMethod("RootViewController", "JS_openUrl:", e);
}
};
t.postEvent = function(e, t) {
cc.sys.isNative && cc.sys.os === cc.sys.OS_ANDROID && jsb.reflection.callStaticMethod("org/xfx/sdk/Helper/SdkHelper", "JS_PostEvent", "(Ljava/lang/String;Ljava/lang/String;)V", e, t);
};
t.payLoad = function(e) {
if (cc.sys.isNative && cc.sys.isNative) {
cc.sys.os === cc.sys.OS_ANDROID && jsb.reflection.callStaticMethod("org/xfx/sdk/Helper/SdkHelper", "JS_payLoad", "(Ljava/lang/String;)V", e);
cc.sys.os === cc.sys.OS_IOS && jsb.reflection.callStaticMethod("RootViewController", "JS_payLoad:", e);
}
};
t.pay = function(e) {
if (cc.sys.isNative && cc.sys.isNative) {
cc.sys.os === cc.sys.OS_ANDROID && jsb.reflection.callStaticMethod("org/xfx/sdk/Helper/SdkHelper", "JS_pay", "(Ljava/lang/String;)V", e);
cc.sys.os === cc.sys.OS_IOS && jsb.reflection.callStaticMethod("RootViewController", "JS_pay:", e);
}
};
return t;
}();
e.GNativeHelper = t;
})(xfx || (xfx = {}));

(function(e) {
var t = function() {
function e() {}
e.get = function(e) {
var t = cc.sys.localStorage.getItem(e);
return "undefined" != typeof t && null != t && "" != t && JSON.parse(unescape(t));
};
e.set = function(e, t) {
Object.keys(t).length > 0 && (t = JSON.stringify(t));
cc.sys.localStorage.setItem(e, escape(t));
};
e.clear = function() {
cc.sys.localStorage.clear();
};
e._secretkey = 117;
return e;
}();
e.GStorage = t;
})(xfx || (xfx = {}));

(function(e) {
var t = function(t) {
__extends(i, t);
function i() {
return null !== t && t.apply(this, arguments) || this;
}
i.getPF = function() {
if (cc.sys.isBrowser) {
if ("undefined" != typeof YFYSDK) return "yfygamer";
if (window.h5api) return "4399";
var t = e.GHttp.getQueryString("pf");
"" != t && null != t || (t = "beta");
return t;
}
if (cc.sys.isNative) return e.GNativeHelper.getPF();
e.GLog.log(window);
return window.qq ? "qq" : window.bl ? "bilibili" : window.ks ? "kuaishou" : cc.sys.platform;
};
i.getChannel = function() {
if (cc.sys.isBrowser) {
var t = e.GHttp.getQueryString("channel");
"" != t && null != t || (t = "dev");
return t;
}
return cc.sys.isNative ? e.GNativeHelper.getChannel() : "minigame";
};
i.getSystemInfo = function() {
return "qq" == i.getPF() ? qq.getSystemInfoSync() : i.getPF() == cc.sys.BYTEDANCE_GAME ? tt.getSystemInfoSync() : i.getPF() == cc.sys.WECHAT_GAME ? wx.getSystemInfoSync() : "bilibili" == i.getPF() ? bl.getSystemInfoSync() : "kuaishou" == i.getPF() ? ks.getSystemInfoSync() : void 0;
};
i.getAdSupport = function() {
if (cc.sys.isBrowser) {
var t = e.GHttp.getQueryString("ad");
"" != t && null != t || (t = "");
return t;
}
if (cc.sys.isNative) return e.GNativeHelper.getAdSupport();
};
i.getUdid = function() {
return e.GNativeHelper.getUniqueId();
};
i.openUrl = function(t) {
cc.sys.isBrowser ? window.open(t) : e.GNativeHelper.openUrl(t);
};
i.udid = "";
return i;
}(cc.Component);
e.GSys = t;
})(xfx || (xfx = {}));

(function(e) {
var t = function() {
function e() {}
e.prototype.startSec = function(e, t, i, n) {
var o = this;
this.cb = i;
this.stopcb = n;
this.sec = t;
this.f = function() {
o.sec--;
if (o.sec <= 0) {
o.stop();
o.stopcb && o.stopcb();
} else o.cb && o.cb(o.sec);
};
this.node = e;
this.node.schedule(this.f, 1);
this.f();
return this;
};
e.prototype.startOnce = function(e, t, i) {
this.f = function() {
i && i();
};
this.node = e;
this.node.scheduleOnce(this.f, t);
return this;
};
e.prototype.addSec = function(e) {
this.sec += e;
};
e.prototype.start = function(e, t, i) {
this.f = function() {
i && i();
};
this.node = e;
this.node.schedule(this.f, t);
return this;
};
e.prototype.stop = function() {
this.node.unschedule(this.f);
};
return e;
}();
e.GTimer = t;
})(xfx || (xfx = {}));

(function(e) {
var t = function() {
function t() {}
t.random = function(e, t) {
e = parseInt(e);
t = parseInt(t);
var i = 0;
i = Math.floor(Math.random() * t);
if (null != e && t >= e) i = Math.floor(Math.random() * (t - e) + e); else if (t < e) return -1;
return i;
};
t.getQueryString = function(e) {
var t = new RegExp("(^|&)" + e + "=([^&]*)(&|$)", "i"), i = window.location.search.substr(1).match(t);
return null != i ? decodeURI(i[2]) : null;
};
t.toThousands = function(e) {
for (var t = [], i = 0, n = (e || 0).toString().split(""), o = n.length - 1; o >= 0; o--) {
i++;
t.unshift(n[o]);
i % 3 || 0 == o || t.unshift(",");
}
return t.join("");
};
t.decodeUnicode = function(e) {
if (e) {
for (var t = 1, i = "", n = 0; n < e.length; n += t) {
t = 1;
var o = e.charAt(n);
if ("\\" == o) if ("u" == e.charAt(n + 1)) {
var a = e.substr(n + 2, 4);
i += String.fromCharCode(parseInt(a, 16).toString(10));
t = 6;
} else i += o; else i += o;
}
return i;
}
};
t.socketDecode = function(e) {
var t = Base64.atob(e), i = t.split("").map(function(e) {
return e.charCodeAt(0);
}), n = new Uint8Array(i), o = pako.inflate(n);
array = new Uint16Array(o);
var a, s = "";
for (a = 0; a < array.length / 8192; a++) s += String.fromCharCode.apply(null, array.slice(8192 * a, 8192 * (a + 1)));
t = s += String.fromCharCode.apply(null, array.slice(8192 * a));
return this.decodeUnicode(t);
};
t.atos = function(e) {
for (var t, i = 0, n = e.length, o = ""; t = e[i++]; ) o += String.fromCharCode(t > 223 && t < 240 && i < n - 1 ? (15 & t) << 12 | (63 & e[i++]) << 6 | 63 & e[i++] : t > 127 && i < n ? (31 & t) << 6 | 63 & e[i++] : t);
return o;
};
t.openPrivacy = function(t) {
e.GSys.getPF() == cc.sys.VIVO_GAME ? cc.sys.openURL(t) : e.GNativeHelper.openPrivacy();
};
t.openOppoMoreGame = function() {
e.GNativeHelper.openOppoMoreGame();
};
t.checkBadWord = function(e) {
return !([ "巾", "斤", "仅", "今", "尽", "进", "劲", "近", "金", "侭", "矜", "津", "夕", "习", "兮", "吸", "西", "戏", "扱", "饩", "系", "希", "析", "昔", "平", "评", "苹", "凭", "帡", "俜", "屏", "娉", "瓶", "淜", "萍", "缾", "刁", "评", "台", "刁", "平", "抬", "吓", "下", "台", "xi", "jin", "jing", "ping", "pin", "抬", "曾", "荫", "权", "习近平", "习&近&平", "习& 近& 平", "邜", "汐", "忚", "扸", "卥", "穸", "肸", "肹", "矽", "怸", "饻", "恓", "郗", "茜", "俙", "徆", "莃", "奚", "娭", "唏", "浠", "狶", "悕", "屖", "栖", "牺", "氥", "息", "悉", "硒", "琋", "赥", "釸", "欷", "晞", "桸", "惜", "烯", "焁", "焈", "淅", "渓", "唽", "菥", "傒", "鄎", "焟", "焬", "犀", "晰", "晳", "翕", "翖", "舾", "粞", "稀", "睎", "惁", "腊", "锡", "皙", "裼", "煕", "厀", "徯", "蒠", "溪", "嵠", "僖", "熙", "熈", "熄", "榽", "蜥", "緆", "餏", "覡", "豨", "瘜", "磎", "膝", "潝", "嘻", "噏", "嬉", "嬆", "凞", "樨", "橀", "暿", "歙", "熺", "熻", "熹", "螅", "螇", "窸", "羲", "錫", "貕", "蹊", "豯", "蟋", "谿", "豀", "瞦", "燨", "犠", "巂", "繥", "糦", "鵗", "譆", "醯", "觹", "鏭", "鐊", "隵", "酅", "巇", "嚱", "犧", "曦", "爔", "饎", "觽", "鼷", "鸂", "蠵", "觿", "鑴", "Xí", "郋", "席", "觋", "習", "袭", "喺", "媳", "蓆", "蒵", "椺", "嶍", "漝", "趘", "槢", "褶", "薂", "隰", "檄", "謵", "鎴", "鳛", "霫", "飁", "騱", "騽", "鰼", "襲", "驨", "Xǐ", "洗", "枲", "玺", "铣", "徙", "喜", "葸", "葈", "鈢", "鉨", "鉩", "蓰", "漇", "屣", "憘", "歖", "禧", "憙", "諰", "謑", "Xì", "屃", "呬", "细", "郄", "怬", "忥", "盻", "恄", "郤", "係", "咥", "屓", "绤", "欯", "阋", "細", "釳", "趇", "舄", "舃", "塈", "隙", "椞", "禊", "慀", "隟", "綌", "赩", "贫", "拼", "频", "聘", "嚬", "蠙", "颦", "礼", "李", "刻", "剋", "勀", "勊", "匼", "嗑", "坷", "坷", "壳", "娔", "客", "尅", "岢", "\\", "*", "习 近 平", "习&近&平", "习& 近& 平", "刁进评下台", "刁进平吓抬", "习尽评吓台", "毛泽东", "周恩来", "刘少奇", "朱德", "彭德怀", "林彪", "刘伯承", "陈毅", "贺龙", "聂荣臻", "徐向前", "罗荣桓", "叶剑英", "李大钊", "陈独秀", "孙中山", "孙文", "孙逸仙", "邓小平", "陈云", "江泽民", "李鹏", "朱镕基", "李瑞环", "尉健行", "李岚清", "胡锦涛", "罗干", "温家宝", "吴邦国", "曾庆红", "贾庆林", "黄菊", "吴官正", "李长春", "吴仪", "回良玉", "曾培炎", "曹刚川", "唐家璇", "华建敏", "陈至立", "张德江", "俞正声", "王乐泉", "刘云山", "王刚", "王兆国", "刘淇", "贺国强", "郭伯雄", "胡耀邦", "王乐泉", "王兆国", "习近平", "李克强", "张高丽", "刘延东", "彭丽媛", "王岐山", "华国锋", "胡耀邦", "曾荫权", "习大大", "吴帮国", "无帮国", "无邦国", "无帮过", "瘟家宝", "假庆林", "甲庆林", "假青林", "离长春", "习远平", "袭近平", "李磕墙", "贺过墙", "和锅枪", "胡主席", "习主席", "毛主席", "布什", "布莱尔", "小泉", "纯一郎", "萨马兰奇", "安南", "阿拉法特", "普京", "默克尔", "克林顿", "里根", "尼克松", "林肯", "杜鲁门", "赫鲁晓夫", "列宁", "斯大林", "马克思", "恩格斯", "金正日", "金日成", "萨达姆", "胡志明", "西哈努克", "希拉克", "撒切尔", "阿罗约", "曼德拉", "卡斯特罗", "富兰克林", "华盛顿", "艾森豪威尔", "拿破仑", "亚历山大", "路易", "拉姆斯菲尔德", "劳拉", "鲍威尔", "奥巴马", "梅德韦杰夫", "金正恩", "安倍晋三", "本拉登", "奥马尔", "柴玲", "达赖", "达赖喇嘛", "江青", "张春桥", "姚文元", "王洪文", "东条英机", "希特勒", "墨索里尼", "冈村秀树", "冈村宁次", "高丽朴", "赵紫阳", "王丹", "沃尔开西", "李洪志", "李大师", "赖昌星", "马加爵", "班禅", "额尔德尼", "山本五十六", "阿扁", "阿扁万岁", "热那亚", "薄熙来", "周永康", "王立军", "令计划", "默罕默德", "徐才厚", "粥永康", "轴永康", "肘永康", "周健康", "粥健康", "周小康", "陈良宇", "李登辉", "连战", "宋楚瑜", "吕秀莲", "郁慕明", "蒋介石", "蒋中正", "蒋经国", "马英九", "新疆势力", "六四", "六四运动", "东方闪电", "茉莉花", "美国之音", "密宗", "民国", "民进党", "民运", "民主", "民主潮", "摩门教", "纳粹", "南华早报", "南蛮", "明慧网", "起义", "亲民党", "瘸腿帮", "人民报", "法轮功", "法轮大法", "打倒共产党", "台独万岁", "圣战", "示威", "台独", "台独分子", "台联", "台湾民国", "台湾岛国", "台湾国", "台湾独立", "太子党", "天安门事件", "屠杀", "小泉", "新党", "新疆独立", "新疆分裂", "新疆国", "疆独", "西藏独立", "西藏分裂", "西藏国", "藏独", "藏青会", "藏妇会", "学潮", "学运", "一党专政", "一中一台", "两个中国", "一贯道", "游行", "圆满", "造反", "真善忍", "镇压", "政变", "政治", "政治反对派", "政治犯", "中共", "共产党", "反党", "反共", "政府", "民主党", "中国之春", "转法轮", "自焚", "共党", "共匪", "苏家屯", "基地组织", "塔利班", "东亚病夫", "支那", "高治联", "高自联", "专政", "专制", "四人帮", "新闻管制", "核工业基地", "核武器", "铀", "原子弹", "氢弹", "导弹", "核潜艇", "大参考", "小参考", "国内动态清样", "东突", "中央电视台", "雪山狮子旗", "占领中环", "两国论", "一边一国", "赤匪", "道教", "多维", "佛教", "佛祖", "释迦牟尼", "如来", "阿弥陀佛", "观世音", "普贤", "文殊", "地藏", "河殇", "回教", "密宗", "摩门教", "穆罕默德", "穆斯林", "升天", "圣母", "圣战", "耶和华", "耶稣", "伊斯兰", "真主安拉", "白莲教", "天主教", "基督教", "东正教", "大法", "法轮", "法轮功", "瘸腿帮", "真理教", "真善忍", "转法轮", "自焚", "走向圆满", "黄大仙", "风水", "跳大神", "神汉", "神婆", "真理教", "大卫教", "阎王", "黑白无常", "牛头马面", "藏独", "高丽棒子", "回回", "疆独", "蒙古鞑子", "台独", "台独分子", "台联", "台湾民国", "西藏独立", "新疆独立", "南蛮", "老毛子", "回民吃猪肉", "蒙古独立", "全能神", "谋杀", "杀人", "吸毒", "贩毒", "赌博", "拐卖", "走私", "卖淫", "造反", "监狱", "强奸", "轮奸", "抢劫", "先奸后杀", "枪支弹药", "下注", "押大", "押小", "抽头", "坐庄", "赌马", "赌球", "筹码", "老虎机", "轮盘赌", "安非他命", "大麻", "可卡因", "海洛因", "冰毒", "摇头丸", "杜冷丁", "鸦片", "罂粟", "迷幻药", "白粉", "嗑药", "卖枪支弹药", "K粉", "k粉", "冰粉", "毒品", "屄", "肏", "屌", "马的", "马白勺", "妈的", "妈白勺", "女马ㄉ", "女马的", "女马白勺", "操你", "操妳", "操他", "操人也", "操她", "操女也", "干你", "干妳", "干他", "干人也", "干她", "干女也", "超你", "超妳", "超他", "超人也", "超她", "超女也", "屌你", "屌我", "屌妳", "屌他", "屌人也", "屌她", "屌女也", "凸你", "凸我", "凸妳", "凸他", "凸人也", "凸她", "凸女也", "插你", "插他", "插我", "插她", "插妳", "臭你", "臭妳", "臭他", "臭人也", "臭她", "臭女也", "机八", "鸡八", "G八", "Ｇ八", "机巴", "鸡巴", "G巴", "Ｇ巴", "机叭", "鸡叭", "G叭", "Ｇ叭", "机芭", "鸡芭", "G芭", "Ｇ芭", "机掰", "鸡掰", "G掰", "Ｇ掰", "机Y", "机Ｙ", "鸡Y", "鸡Ｙ", "机8", "鸡８", "靠爸", "靠母", "哭爸", "哭母", "靠北", "老GY", "老ＧＹ", "干GY", "干ＧＹ", "操GY", "操ＧＹ", "超GY", "超ＧＹ", "臭GY", "臭ＧＹ", "干七八", "干78", "干７８", "操七八", "操78", "操７８", "超七八", "超78", "超７８", "臭七八", "臭78", "臭７８", "懒叫", "懒教", "妈B", "鸡巴", "我日", "婊", "屌", "璩美凤", "操你", "阴茎", "妈的", "日你", "阴道", "干你", "干死", "强奸", "你妈", "TNND", "幼齿", "干死你", "作爱", "阝月", "歇逼", "蛤蟆", "发骚", "招妓", "阴唇", "操你妈", "精子", "奸淫", "菜逼", "奶奶的", "日死你", "贱人", "江八点", "你娘", "肛交", "破鞋", "贱逼", "娘的", "狗卵子", "骚货", "操蛋", "大比", "龟公", "穷逼", "欠日", "狗b", "牛逼", "装逼", "妈批", "欠操", "我操你", "烂逼", "你爸", "屁眼", "密穴", "鸡奸", "群奸", "烂比", "牛比", "喷你", "大b", "小b", "性欲", "你大爷", "淫荡", "轮奸", "中国猪", "狂操", "插你", "婊子", "我操", "淫秽", "江猪媳", "狗屎", "十八摸", "操逼", "二B", "猪毛", "狗操", "奶子", "大花逼", "逼样", "去你妈的", "完蛋操", "下贱", "淫穴", "猪操", "妓女", "阴水", "操比", "精液", "卖比", "16dy-图库", "獸交", "爱女人", "拔出来", "操b", "插进", "插我", "插穴", "吃精", "抽插", "大乳", "调教", "黄色电影", "激情电影", "轮暴", "迷奸", "乳房", "色猫", "色欲", "性爱图库", "亚情", "淫亂", "淫女", "淫蕩", "淫水", "淫汁", "幼圖", "中文搜性网", "自慰", "鷄巴", "學生妹", "１８歲淫亂", "999日本妹", "幹炮", "摸阴蒂", "金鳞岂是池中物", "掰穴皮卡丘", "白虎少妇", "白虎阴穴", "包二奶", "暴淫", "逼痒", "蕩妹", "肥逼", "粉穴", "干穴", "开苞", "口活", "狼友", "春药", "风艳阁", "激情小说", "兽欲", "全裸", "秘唇", "蜜穴", "玉穴", "应召", "菊花蕾", "大力抽送", "干的爽", "肉蒲团", "后庭", "淫叫", "男女交欢", "极品波霸", "兽奸", "流淫", "销魂洞", "操烂", "成人网站", "淫色", "一夜欢", "姦淫", "给你爽", "偷窥图片", "性奴", "大奶头", "奸幼", "中年美妇", "豪乳", "喷精", "逼奸", "脱内裤", "发浪", "浪叫", "肉茎", "菊花洞", "成人自拍", "自拍美穴", "抠穴", "颜射", "肉棍", "淫水爱液", "阴核", "露B", "母子奸情", "人妻熟女", "色界", "丁香社区", "爱图公园", "色色五月天", "鹿城娱乐", "色色", "幼香阁", "隐窝窝", "乱伦熟女网", "插阴", "露阴照", "美幼", "97sese", "嫩鲍鱼", "日本AV女优", "美女走光", "33bbb走光", "激情贴图", "成人论坛", "就去诱惑", "浴室自拍", "BlowJobs", "激情裸体", "丽春苑", "窝窝客", "银民吧", "亚洲色", "碧香亭", "爱色cc", "妹妹骚图", "宾馆女郎", "美腿丝足", "好色cc", "无码长片", "淫水涟涟", "放荡少妇", "成人图片", "黄金圣水", "脚交", "勾魂少妇", "女尻", "我要性交", "SM女王", "乳此丝袜", "日本灌肠", "集体性爱", "国产骚货", "操B指南", "亚洲淫娃", "熟女乱伦", "SM舔穴", "無碼H漫", "大胆少女", "乳此丰满", "屄屄特写", "熟女颜射", "要色色", "耻辱轮奸", "巨乳素人", "妩媚挑逗", "骚姨妈", "裸体少妇", "美少妇", "射奶", "杨思敏", "野外性交", "风骚淫荡", "白虎嫩B", "明星淫图", "淫乱熟女", "高清性愛", "高潮集锦", "淫兽学园", "俏臀摄魄", "有容奶大", "无套内射", "毛鲍", "3P炮图", "性交课", "激凸走光", "性感妖娆", "人妻交换", "监禁陵辱", "生徒胸触", "東洋屄", "翘臀嫩穴", "春光外泻", "淫妇自慰", "本土无码", "淫妻交换", "日屄", "近亲相奸", "艳乳", "白虎小穴", "肛门喷水", "淫荡贵妇", "鬼畜轮奸", "浴室乱伦", "生奸内射", "国产嫖娼", "白液四溅", "带套肛交", "大乱交", "精液榨取", "性感乳娘", "魅惑巨乳", "无码炮图", "群阴会", "人性本色", "极品波神", "淫乱工作", "白浆四溅", "街头扒衣", "口内爆射", "嫩BB", "肛门拳交", "灌满精液", "莲花逼", "自慰抠穴", "人妻榨乳", "拔屄自拍", "洗肠射尿", "人妻色诱", "淫浆", "狂乳激揺", "騷浪", "射爽", "蘚鮑", "制服狩", "無毛穴", "骚浪美女", "肏屄", "舌头穴", "人妻做爱", "插逼", "爆操", "插穴止痒", "骚乳", "食精", "爆乳娘", "插阴茎", "黑毛屄", "肉便器", "肉逼", "淫亂潮吹", "母奸", "熟妇人妻", "発射", "幹砲", "性佣", "爽穴", "插比", "嫩鲍", "骚母", "吃鸡巴", "金毛穴", "体奸", "爆草", "操妻", "a4u", "酥穴", "屄毛", "厕所盗摄", "艳妇淫女", "掰穴打洞", "盗撮", "薄码", "少修正", "巧淫奸戏", "成人片", "换妻大会", "破处", "穴爽", "g点", "欢欢娱乐时空", "近親相姦", "裤袜", "乱伦", "买春", "妹妹阴毛", "免费成人网站", "免费偷窥网", "免费A片", "摩洛客", "嫩b", "捏弄", "女优", "肉棒", "骚姐姐", "色区", "色书库", "射颜", "手淫", "兽交", "吸精少女", "下流地带", "性虎", "性饥渴", "阴部", "淫妹", "淫图", "幼交", "欲火", "援交妹", "嫩屄", "嫩女", "噴精", "情色天崖", "情色文学", "群交亂舞日本骚货", "肉唇", "肉沟", "肉棍干骚妇", "肉壶", "肉淫器吞精", "骚妹", "骚女", "骚水", "骚穴", "色狐狸网址", "色狼论坛", "色狼小说", "湿穴", "爽死我了", "舔逼", "舔屁眼", "好嫩", "大波", "亂倫", "做爱电影", "色诱", "秘裂", "采花堂", "含屌", "亚洲性虐", "夫妻自拍", "熟女", "操穴", "裹本", "淫妇", "嫩逼", "淫贱", "欢乐性今宵", "巨乳", "性愛圖片", "学生妹", "炮友之家", "花花公子", "一夜情", "乳沟", "淫虫", "叫床", "porn", "小姐打飞机", "少女被插", "Ｘ到噴屎尿", "口淫", "按摩棒", "操我", "奸情", "被干", "露逼", "美女高潮", "日逼", "肉洞", "阴缔", "插暴", "人妻", "内射", "肉具", "欲仙欲浪", "玉乳", "被插", "吞精", "暴乳", "成人午夜场", "买春堂", "性之站", "成人社区", "群交", "激情聊天", "三八淫", "做爱自拍", "淫妻", "夫妻俱乐部", "激情交友", "诱色uu", "就去色色", "熟妇", "mm美图", "走光偷拍", "77bbb", "虎骑", "咪咪图片", "成人导航", "深爱色色", "厕所偷拍", "成人A片", "夫妻多p", "我就色", "释欲", "你色吗", "裙内偷拍", "男女蒲典", "色97爱", "丝诱", "人妻自拍", "色情工厂", "色色婷婷", "美体艳姿", "颜射自拍", "熟母", "肉丝裤袜", "sm调教", "打野炮", "赤裸天使", "淫欲世家", "就去日", "爱幼阁", "巨屌", "花样性交", "裸陪", "夫妻3p", "大奶骚女", "性愛插穴", "日本熟母", "幼逼", "淫水四溅", "大胆出位", "旅馆自拍", "无套自拍", "快乐AV", "国产无码", "强制浣肠", "援交自拍", "凸肉优", "撅起大白腚", "骚妹妹", "插穴手淫", "双龙入洞", "美女吞精", "处女开包", "调教虐待", "淫肉诱惑", "激情潮喷", "骚穴怒放", "馒头屄", "无码丝袜", "写真", "寂寞自摸", "警奴", "轮操", "淫店", "精液浴", "淫乱诊所", "极品奶妹", "惹火身材", "暴力虐待", "巨乳俏女医", "扉之阴", "淫の方程式", "丁字裤翘臀", "轮奸内射", "空姐性交", "美乳斗艳", "舔鸡巴", "骚B熟女", "淫丝荡袜", "奴隷调教", "阴阜高耸", "翘臀嫩逼", "口交放尿", "媚药少年", "暴奸", "无修正", "国产AV", "淫水横流", "插入内射", "东热空姐", "大波粉B", "互舔淫穴", "丝袜淫妇", "乳此动人", "大波骚妇", "无码做爱", "口爆吞精", "放荡熟女", "巨炮兵团", "叔嫂肉欲", "肉感炮友", "爱妻淫穴", "无码精选", "超毛大鲍", "熟妇骚器", "内射美妇", "毒龙舔脚", "性爱擂台", "圣泉学淫", "性奴会", "密室淫行", "亮屄", "操肿", "无码淫女", "玩逼", "淫虐", "我就去色", "淫痴", "风骚欲女", "亮穴", "操穴喷水", "幼男", "肉箫", "巨骚", "骚妻", "漏逼", "骚屄", "大奶美逼", "高潮白浆", "性战擂台", "淫女炮图", "小穴", "淫水横溢", "性交吞精", "姦染", "淫告白", "乳射", "操黑", "朝天穴", "公媳乱", "女屄", "慰春情", "集体淫", "淫B", "屄屄", "肛屄", "小嫩鸡", "舔B", "嫩奶", "a4y", "品穴", "淫水翻騰", "一本道", "乳尻", "羞耻母", "艳照", "三P", "露毛", "紧穴", "露点", "18禁", "g片", "teen", "無碼電影", "爱液", "插b", "赤裸", "荡妇", "荡女", "浪穴", "露穴", "美穴", "猛插", "迷药", "嫩穴", "肉穴", "乳交", "乳头", "无码", "吸精", "现代情色小说", "性交图", "性息", "艳情小说", "阴部特写", "阴道图片", "淫书", "幼女", "玉蒲团玉女心经", "援助交易", "中国成人论坛", "中国性爱城", "自拍写真", "做爱图片", "掰穴", "万淫堂", "穴图", "穴淫", "艳舞淫业", "咬着龟头", "要射了", "一夜性网", "阴茎插小穴", "陰穴新玩法", "婬乱军团", "淫逼", "淫姐", "淫浪", "淫流", "淫糜", "淫蜜", "淫魔", "淫母", "淫妞", "淫奴", "淫娃", "淫液", "钻插", "H动漫", "交换夫妻", "美腿", "舔脚", "蜜洞", "丝袜", "淫情", "亚洲情色网", "强奸处女", "鸡巴暴胀", "美乳", "大众色情成人网", "火辣图片", "淫声浪语", "疯狂抽送", "淫河", "强暴", "多人性愛", "操屄", "浪女", "色情论坛", "性虎色网", "淫欲日本", "操死", "色迷城", "petgirl", "骚女叫春", "成人百强", "猖妓", "天天干贴图", "密穴贴图", "凌辱", "偷欢", "小逼", "酥痒", "品色堂", "浪妇", "嫖妓指南", "肉缝", "色窝窝", "被操", "巨奶", "骚洞", "阴精", "阴阜", "阴屄", "群魔色舞", "扒穴", "六月联盟", "55sss偷拍区", "张筱雨", "xiao77", "极品黑丝", "丝袜写真", "天天情色", "成人小说", "成人文学", "情色艺术天空", "222se图片", "偷拍", "淫色贴图", "厕奴", "美女成人", "酥胸诱惑", "五月天", "人体摄影", "东北xx网", "玛雅网", "成人bt", "周六性吧", "爆乳", "诱惑视频", "裙下风光", "嘻游中国", "操母狗", "御の二代目", "丝袜足交", "肮脏美学", "亚洲有码", "欲仙欲死", "丝袜高跟", "偷拍美穴", "原味丝袜", "裸露自拍", "针孔偷拍", "放荡少妇宾馆", "性感肉丝", "拳交", "迫奸", "品香堂", "北京xx网", "虐奴", "情色导航", "欧美大乳", "欧美无套", "骚妇露逼", "炮友", "淫水丝袜", "母女双飞", "老少乱伦", "幼妓", "素人娘", "前凸后翘", "制服誘惑", "舔屄", "色色成人", "迷奸系列", "性交无码", "惹火自拍", "胯下呻吟", "淫驴屯", "少妇偷情", "护士诱惑", "群奸乱交", "极品白虎", "曲线消魂", "淫腔", "无码淫漫", "假阳具插穴", "蝴蝶逼", "自插小穴", "SM援交", "西洋美女", "爱液横流", "无码无套", "淫战群P", "口爆", "酒店援交", "乳霸", "湿身诱惑", "火辣写真", "动漫色图", "熟女护士", "粉红穴", "经典炮图", "童颜巨乳", "性感诱惑", "援交薄码", "美乳美穴", "奇淫宝鉴", "美骚妇", "跨下呻吟", "无毛美少女", "流蜜汁", "日本素人", "爆乳人妻", "妖媚熟母", "日本有码", "激情打炮", "制服美妇", "无码彩图", "放尿", "入穴一游", "丰唇艳姬", "群奸轮射", "高级逼", "MM屄", "美臀嫰穴", "淫东方", "国产偷拍", "清晰内射", "嫩穴肉缝", "雪腿玉胯", "骚妇掰B", "白嫩骚妇", "梅花屄", "猛操狂射", "潮喷", "无码体验", "吞精骚妹", "紧缚凌辱", "奸淫电车", "堕淫", "颜骑", "互淫", "逼毛", "胸濤乳浪", "夫妻乱交", "黑屄", "奶大屄肥", "拔屄", "穴海", "换妻杂交", "狂插", "黑逼", "粉屄", "口射", "多人轮", "奶挺臀翘", "扒屄", "痴乳", "鬼輪姦", "乳爆", "浴尿", "淫样", "発妻", "姫辱", "插后庭", "操爽", "嫩缝", "操射", "骚妈", "激插", "暴干", "母子交欢", "嫐屄", "足脚交", "露屄", "柔阴术", "相奸", "淫师荡母", "欠干", "桃园蜜洞", "二穴中出", "奴畜抄", "连続失禁", "大鸡巴", "玩穴", "性交自拍", "叫鸡", "骚浪人妻", "妈B", "鸡巴", "我日", "婊", "屌", "璩美凤", "操你", "阴茎", "妈的", "日你", "阴道", "干你", "干死", "强奸", "你妈", "TNND", "幼齿", "干死你", "作爱", "阝月", "歇逼", "蛤蟆", "发骚", "招妓", "阴唇", "操你妈", "精子", "奸淫", "菜逼", "奶奶的", "日死你", "贱人", "江八点", "你娘", "肛交", "破鞋", "贱逼", "娘的", "狗卵子", "骚货", "操蛋", "大比", "龟公", "穷逼", "欠日", "狗b", "牛逼", "妈批", "欠操", "我操你", "烂逼", "你爸", "屁眼", "密穴", "鸡奸", "群奸", "烂比", "牛比", "喷你", "大b", "小b", "性欲", "你大爷", "淫荡", "轮奸", "中国猪", "狂操", "插你", "婊子", "我操", "淫秽", "江猪媳", "狗屎", "十八摸", "操逼", "二B", "猪毛", "狗操", "奶子", "大花逼", "逼样", "去你妈的", "完蛋操", "下贱", "淫穴", "猪操", "妓女", "阴水", "操比", "精液", "卖比", "16dy-图库", "獸交", "爱女人", "拔出来", "操b", "插进", "插我", "插穴", "吃精", "抽插", "大乳", "调教", "黄色电影", "激情电影", "轮暴", "迷奸", "乳房", "色猫", "色欲", "性爱图库", "亚情", "淫亂", "淫女", "淫蕩", "淫水", "淫汁", "幼圖", "中文搜性网", "自慰", "鷄巴", "學生妹", "１８歲淫亂", "999日本妹", "幹炮", "摸阴蒂", "金鳞岂是池中物", "掰穴皮卡丘", "白虎少妇", "白虎阴穴", "包二奶", "暴淫", "逼痒", "蕩妹", "肥逼", "粉穴", "干穴", "开苞", "口活", "狼友", "春药", "风艳阁", "激情小说", "兽欲", "全裸", "秘唇", "蜜穴", "玉穴", "应召", "菊花蕾", "大力抽送", "干的爽", "肉蒲团", "后庭", "淫叫", "男女交欢", "极品波霸", "兽奸", "流淫", "销魂洞", "操烂", "成人网站", "淫色", "一夜欢", "姦淫", "给你爽", "偷窥图片", "性奴", "大奶头", "奸幼", "中年美妇", "豪乳", "喷精", "逼奸", "脱内裤", "发浪", "浪叫", "肉茎", "菊花洞", "成人自拍", "自拍美穴", "抠穴", "颜射", "肉棍", "淫水爱液", "阴核", "露B", "母子奸情", "人妻熟女", "色界", "丁香社区", "爱图公园", "色色五月天", "鹿城娱乐", "色色", "幼香阁", "隐窝窝", "乱伦熟女网", "插阴", "露阴照", "美幼", "97sese", "嫩鲍鱼", "日本AV女优", "美女走光", "33bbb走光", "激情贴图", "成人论坛", "就去诱惑", "浴室自拍", "BlowJobs", "激情裸体", "丽春苑", "窝窝客", "银民吧", "亚洲色", "碧香亭", "爱色cc", "妹妹骚图", "宾馆女郎", "美腿丝足", "好色cc", "无码长片", "淫水涟涟", "放荡少妇", "成人图片", "黄金圣水", "脚交", "勾魂少妇", "女尻", "我要性交", "SM女王", "乳此丝袜", "日本灌肠", "集体性爱", "国产骚货", "操B指南", "亚洲淫娃", "熟女乱伦", "SM舔穴", "無碼H漫", "大胆少女", "乳此丰满", "屄屄特写", "熟女颜射", "要色色", "耻辱轮奸", "巨乳素人", "妩媚挑逗", "骚姨妈", "裸体少妇", "美少妇", "射奶", "杨思敏", "野外性交", "风骚淫荡", "白虎嫩B", "明星淫图", "淫乱熟女", "高清性愛", "高潮集锦", "淫兽学园", "俏臀摄魄", "有容奶大", "无套内射", "毛鲍", "3P炮图", "性交课", "激凸走光", "性感妖娆", "人妻交换", "监禁陵辱", "生徒胸触", "東洋屄", "翘臀嫩穴", "春光外泻", "淫妇自慰", "本土无码", "淫妻交换", "日屄", "近亲相奸", "艳乳", "白虎小穴", "肛门喷水", "淫荡贵妇", "鬼畜轮奸", "浴室乱伦", "生奸内射", "国产嫖娼", "白液四溅", "带套肛交", "大乱交", "精液榨取", "性感乳娘", "魅惑巨乳", "无码炮图", "群阴会", "人性本色", "极品波神", "淫乱工作", "白浆四溅", "街头扒衣", "口内爆射", "嫩BB", "肛门拳交", "灌满精液", "莲花逼", "自慰抠穴", "人妻榨乳", "拔屄自拍", "洗肠射尿", "人妻色诱", "淫浆", "狂乳激揺", "騷浪", "射爽", "蘚鮑", "制服狩", "無毛穴", "骚浪美女", "肏屄", "舌头穴", "人妻做爱", "插逼", "爆操", "插穴止痒", "骚乳", "食精", "爆乳娘", "插阴茎", "黑毛屄", "肉便器", "肉逼", "淫亂潮吹", "母奸", "熟妇人妻", "発射", "幹砲", "性佣", "爽穴", "插比", "嫩鲍", "骚母", "吃鸡巴", "金毛穴", "体奸", "爆草", "操妻", "a4u", "酥穴", "屄毛", "厕所盗摄", "艳妇淫女", "掰穴打洞", "盗撮", "薄码", "少修正", "巧淫奸戏", "成人片", "换妻大会", "破处", "穴爽", "g点", "欢欢娱乐时空", "近親相姦", "裤袜", "乱伦", "买春", "妹妹阴毛", "免费成人网站", "免费偷窥网", "免费A片", "摩洛客", "嫩b", "捏弄", "女优", "肉棒", "骚姐姐", "色区", "色书库", "射颜", "手淫", "兽交", "吸精少女", "下流地带", "性虎", "性饥渴", "阴部", "淫妹", "淫图", "幼交", "欲火", "援交妹", "嫩屄", "嫩女", "噴精", "情色天崖", "情色文学", "群交亂舞", "日本骚货", "肉唇", "肉沟", "肉棍干骚妇", "肉壶", "肉淫器吞精", "骚妹", "骚女", "骚水", "骚穴", "色狐狸网址", "色狼论坛", "色狼小说", "湿穴", "爽死我了", "舔逼", "舔屁眼", "好嫩", "大波", "亂倫", "做爱电影", "色诱", "秘裂", "采花堂", "含屌", "亚洲性虐", "夫妻自拍", "熟女", "操穴", "裹本", "淫妇", "嫩逼", "淫贱", "欢乐性今宵", "巨乳", "性愛圖片", "学生妹", "炮友之家", "花花公子", "一夜情", "乳沟", "淫虫", "叫床", "porn", "小姐打飞机", "少女被插", "Ｘ到噴屎尿", "口淫", "按摩棒", "操我", "奸情", "被干", "露逼", "美女高潮", "日逼", "肉洞", "阴缔", "插暴", "人妻", "内射", "肉具", "欲仙欲浪", "玉乳", "被插", "吞精", "暴乳", "成人午夜场", "买春堂", "性之站", "成人社区", "群交", "激情聊天", "三八淫", "做爱自拍", "淫妻", "夫妻俱乐部", "激情交友", "诱色uu", "就去色色", "熟妇", "mm美图", "走光偷拍", "77bbb", "虎骑", "咪咪图片", "成人导航", "深爱色色", "厕所偷拍", "成人A片", "夫妻多p", "我就色", "释欲", "你色吗", "裙内偷拍", "男女蒲典", "色97爱", "丝诱", "人妻自拍", "色情工厂", "色色婷婷", "美体艳姿", "颜射自拍", "熟母", "肉丝裤袜", "sm调教", "打野炮", "赤裸天使", "淫欲世家", "就去日", "爱幼阁", "巨屌", "花样性交", "裸陪", "夫妻3p", "大奶骚女", "性愛插穴", "日本熟母", "幼逼", "淫水四溅", "大胆出位", "旅馆自拍", "无套自拍", "快乐AV", "国产无码", "强制浣肠", "援交自拍", "凸肉优", "撅起大白腚", "骚妹妹", "插穴手淫", "双龙入洞", "美女吞精", "处女开包", "调教虐待", "淫肉诱惑", "激情潮喷", "骚穴怒放", "馒头屄", "无码丝袜", "写真", "寂寞自摸", "警奴", "轮操", "淫店", "精液浴", "淫乱诊所", "极品奶妹", "惹火身材", "暴力虐待", "巨乳俏女医", "扉之阴", "淫の方程式", "丁字裤翘臀", "轮奸内射", "空姐性交", "美乳斗艳", "舔鸡巴", "骚B熟女", "淫丝荡袜", "奴隷调教", "阴阜高耸", "翘臀嫩逼", "口交放尿", "媚药少年", "暴奸", "无修正", "国产AV", "淫水横流", "插入内射", "东热空姐", "大波粉B", "互舔淫穴", "丝袜淫妇", "乳此动人", "大波骚妇", "无码做爱", "口爆吞精", "放荡熟女", "巨炮兵团", "叔嫂肉欲", "肉感炮友", "爱妻淫穴", "无码精选", "超毛大鲍", "熟妇骚器", "内射美妇", "毒龙舔脚", "性爱擂台", "圣泉学淫", "性奴会", "密室淫行", "亮屄", "操肿", "无码淫女", "玩逼", "淫虐", "我就去色", "淫痴", "风骚欲女", "亮穴", "操穴喷水", "幼男", "肉箫", "巨骚", "骚妻", "漏逼", "骚屄", "大奶美逼", "高潮白浆", "性战擂台", "淫女炮图", "小穴", "淫水横溢", "性交吞精", "姦染", "淫告白", "乳射", "操黑", "朝天穴", "公媳乱", "女屄", "慰春情", "集体淫", "淫B", "屄屄", "肛屄", "小嫩鸡", "舔B", "嫩奶", "a4y", "品穴", "淫水翻騰", "一本道", "乳尻", "羞耻母", "艳照", "三P", "露毛", "紧穴", "露点", "18禁", "g片", "teen", "無碼電影", "爱液", "插b", "赤裸", "荡妇", "荡女", "浪穴", "露穴", "美穴", "猛插", "迷药", "嫩穴", "肉穴", "乳交", "乳头", "无码", "吸精", "现代情色小说", "性交图", "性息", "艳情小说", "阴部特写", "阴道图片", "淫书", "幼女", "玉蒲团玉女心经", "援助交易", "中国成人论坛", "中国性爱城", "自拍写真", "做爱图片", "掰穴", "万淫堂", "穴图", "穴淫", "艳舞淫业", "咬着龟头", "要射了", "一夜性网", "阴茎插小穴", "陰穴新玩法", "婬乱军团", "淫逼", "淫姐", "淫浪", "淫流", "淫糜", "淫蜜", "淫魔", "淫母", "淫妞", "淫奴", "淫娃", "淫液", "钻插", "H动漫", "交换夫妻", "美腿", "舔脚", "蜜洞", "丝袜", "淫情", "亚洲情色网", "强奸处女", "鸡巴暴胀", "美乳", "大众色情成人网", "火辣图片", "淫声浪语", "疯狂抽送", "淫河", "强暴", "多人性愛", "操屄", "浪女", "色情论坛", "性虎色网", "淫欲日本", "操死", "色迷城", "petgirl", "骚女叫春", "成人百强", "猖妓", "天天干贴图", "密穴贴图", "凌辱", "偷欢", "小逼", "酥痒", "品色堂", "浪妇", "嫖妓指南", "肉缝", "色窝窝", "被操", "巨奶", "骚洞", "阴精", "阴阜", "阴屄", "群魔色舞", "扒穴", "六月联盟", "55sss偷拍区", "张筱雨", "xiao77", "极品黑丝", "丝袜写真", "天天情色", "成人小说", "成人文学", "情色艺术天空", "222se图片", "偷拍", "淫色贴图", "厕奴", "美女成人", "酥胸诱惑", "五月天", "人体摄影", "东北xx网", "玛雅网", "成人bt", "周六性吧", "爆乳", "诱惑视频", "裙下风光", "嘻游中国", "操母狗", "御の二代目", "丝袜足交", "肮脏美学", "亚洲有码", "欲仙欲死", "丝袜高跟", "偷拍美穴", "原味丝袜", "裸露自拍", "针孔偷拍", "放荡少妇宾馆", "性感肉丝", "拳交", "迫奸", "品香堂", "北京xx网", "虐奴", "情色导航", "欧美大乳", "欧美无套", "骚妇露逼", "炮友", "淫水丝袜", "母女双飞", "老少乱伦", "幼妓", "素人娘", "前凸后翘", "制服誘惑", "舔屄", "色色成人", "迷奸系列", "性交无码", "惹火自拍", "胯下呻吟", "淫驴屯", "少妇偷情", "护士诱惑", "群奸乱交", "极品白虎", "曲线消魂", "淫腔", "无码淫漫", "假阳具插穴", "蝴蝶逼", "自插小穴", "SM援交", "西洋美女", "爱液横流", "三级片", "东京热", "无码无套", "淫战群P", "口爆", "酒店援交", "乳霸", "湿身诱惑", "火辣写真", "动漫色图", "熟女护士", "粉红穴", "经典炮图", "童颜巨乳", "性感诱惑", "援交薄码", "美乳美穴", "奇淫宝鉴", "美骚妇", "跨下呻吟", "无毛美少女", "流蜜汁", "日本素人", "爆乳人妻", "妖媚熟母", "日本有码", "激情打炮", "制服美妇", "无码彩图", "放尿", "入穴一游", "丰唇艳姬", "群奸轮射", "高级逼", "MM屄", "美臀嫰穴", "淫东方", "国产偷拍", "清晰内射", "嫩穴肉缝", "雪腿玉胯", "骚妇掰B", "白嫩骚妇", "梅花屄", "猛操狂射", "潮喷", "无码体验", "吞精骚妹", "紧缚凌辱", "奸淫电车", "堕淫", "颜骑", "互淫", "逼毛", "胸濤乳浪", "夫妻乱交", "黑屄", "奶大屄肥", "拔屄", "穴海", "换妻杂交", "狂插", "黑逼", "粉屄", "口射", "多人轮", "奶挺臀翘", "扒屄", "痴乳", "鬼輪姦", "乳爆", "浴尿", "淫样", "発妻", "姫辱", "插后庭", "操爽", "嫩缝", "操射", "骚妈", "激插", "暴干", "母子交欢", "嫐屄", "足脚交", "露屄", "柔阴术", "相奸", "淫师荡母", "欠干", "桃园蜜洞", "二穴中出", "奴畜抄", "连続失禁", "大鸡巴", "玩穴", "性交自拍", "叫鸡", "骚浪人妻", "做爱", "操", "坐台", "自焚", "子宫", "杂种", "淫", "阴毛", "阴户", "阴蒂", "爷爷", "摇头丸", "阳具", "性交", "性爱", "小鸡鸡", "小弟弟", "小便", "武藤", "慰安妇", "猥亵", "猥琐", "生殖", "煞笔", "傻逼", "傻B", "色情", "骚逼", "三陪", "肉欲", "肉体", "情色", "排泄", "女干", "灭族", "梅毒", "卵子", "淋病", "口交", "尻", "贱", "鸡吧", "鸡八", "胡瘟", "龟头", "狗日", "狗娘", "根正苗红", "睾丸", "疯狗", "腚", "大便", "打炮", "打飞机", "娼", "肏", "瘪三", "妈逼", "屄", "妈", "爸", "爹", "爷", "奶", "儿子", "sm", "尼玛", "装B", "偷窥视频", "裸聊", "兽兽门", "艾滋", "艾滋病", "二逼", "阳物", "找小姐", "开房", "援交", "黄色网站", "大血逼", "大血比", "性虐", "ADMIN", "Admin", "xtl", "system", "admin", "Administrator", "administrator", "管理", "管里", "管理员", "服务管理", "服务器", "活动管理员", "冬季热", "官方", "维护", "系统", "系统公告", "审查", "巡查", "监督", "监管", "game", "master", "GAMEMASTER", "GameMaster", "GM", "Gm", "gm", "gm", "游戏管理员", "Client", "Server", "CS", "Cs", "cs", "cS", "KEFU", "kefu", "Kefu", "KeFu", "助理", "客户服务", "客服", "服务天使", "TEsT", "tESt", "test", "test", "TeSt", "tEST", "Test", "测试", "辅助程序", " ", "运营", "运营者", "运营组", "运营商", "运营长", "运营官", "运营人", "蔡文胜", "李兴平", "汪东风", "骆海坚", "曹政", "sf", "私服", "私人服务器", "wg", "外挂", "&", "ㄅ", "ㄆ", "ㄇ", "ㄈ", "ㄉ", "ㄊ", "ㄋ", "ㄌ", "ㄍ", "ㄎ", "ㄏ", "ㄐ", "ㄑ", "ㄒ", "ㄓ", "ㄔ", "ㄕ", "ㄖ", "ㄗ", "ㄘ", "ㄙ", "ㄚ", "ㄛ", "ㄜ", "ㄝ", "ㄞ", "ㄟ", "ㄠ", "ㄡ", "ㄢ", "ㄣ", "ㄤ", "ㄥ", "ㄦ", "ㄧ", "ㄨ", "ㄩ", "鞴", "鐾", "瘭", "镳", "黪", "瘥", "觇", "孱", "廛", "蒇", "冁", "羼", "螭", "傺", "瘛", "舂", "艟", "瘳", "雠", "搋", "嘬", "辏", "殂", "汆", "爨", "榱", "毳", "皴", "蹉", "鹾", "纛", "髑屙民", "莪", "苊", "鲕", "鲼", "瀵", "酆", "幞", "黻", "呒", "黼", "阝", "阝月", "彀", "觏", "毂", "汩", "罟", "嘏", "鲴", "宄", "庋", "刿", "虢", "馘", "撖", "夯", "薅", "曷", "翮", "曷", "翮", "觳", "冱", "怙", "戽", "祜", "瓠", "鹱", "溷", "耠", "锪", "劐", "蠖", "丌", "乩", "赍", "殛", "蕺", "掎", "彐", "芰", "跽", "鲚", "葭", "恝", "湔", "搛", "鲣", "鞯", "囝", "趼", "醮", "疖", "苣", "屦", "醵", "蠲", "桊", "鄄", "谲", "爝", "麇", "贶", "悝", "喟", "仂", "泐", "鳓", "诔", "酹", "嫠", "黧", "蠡", "醴", "鳢", "轹", "詈", "跞", "奁", "臁", "蚍", "埤", "罴", "鼙", "庀", "仳", "圮綦", "屺", "綮", "汔", "碛", "葜", "佥", "岍", "愆", "搴", "钤", "掮", "凵", "肷", "椠", "戕", "锖", "檠", "苘", "謦", "庆红", "跫", "銎", "邛", "筇", "蛩鼽", "诎", "麴", "黢", "劬", "朐", "璩", "蘧", "衢", "蠼毵", "糁", "xijinping", "likeqiang", "zhangdejiang", "yuzhengsheng", "liuyunshan", "wangqishan", "zhanggaoli", "dishun", "Dishun", "hujintao", "jiangzemin", "likeqiang", "zhangdejiang", "wangqishan", "liuyunshan", "zhanggaoli", "pengliyuan", "quannengshenjiao", "liruihuan", "wenjiabao", "lipeng", "lichangchun", "wubangguo", "zhurongji", "zhouyongkang", "maozedong", "zhouenlai", "lihongzhi", "boxilai", "liulijun", "xinjiangduli", "xizangduli", "xinwenguanzhi", "lianggezhongguo", "taiwanduli", "dalailama", "sex", "fuck", "bitch", "lilanqing", "jiaqinglin", "falungong", "falundafahao", "xiejiao", "gongchandang", "zhonghuaminguo", "yidangzhuanzheng", "liushaoqi", "xucaihou", "zhaoziyang", "dengxiaoping", "jiangjieshi", "jiangjingguo", "chenshuibian", "huimin", "yisilan", "zhenzhu", "shijiamouni", "taidu", "liusi", "zengqinghong", "tiananmen", "renmindahuitang", "dang", "guojia", "lingjihua", "DISHUN", "DiShun", "zhude", "pengdehuai", "linbiao", "liubocheng", "chenyi", "helong", "nierongzhen", "xuxiangqian", "luoronghuan", "yejianying", "lidazhao", "chenduxiu", "sunzhongshan", "sunwen", "sunyixian", "chenyun", "liruihuan", "weijianxing", "lilanqing", "luogan", "zengqinghong", "huangju", "wuguanzheng", "lichangchun", "wuyi", "huiliangyu", "zengpeiyan", "caogangchuan", "tangjiaxuan", "huajianmin", "chenzhili", "zhangdejiang", "yuzhengsheng", "wanglequan", "liuyunshan", "wanggang", "wangzhaoguo", "liuqi", "heguoqiang", "guobaxiong", "huyaobang", "wanglequan", "wangzhaoguo", "bushi", "bulaier", "xiaoquan", "chunyilang", "samalanqi", "annan", "Alafate", "pujing", "mokeer", "kelindun", "ligen", "nikesong", "linken", "dulumen", "heluxiaofu", "liening", "sidalin", "makesi", "engesi", "jinzhengri", "jinricheng", "sadamu", "huzhiming", "xihanuke", "xilake", "saqieer", "Aluoyue", "mandela", "kasiteluo", "fulankelin", "huashengdun", "aisenhaoweier", "napolun", "yalishanda", "luyi", "lamusifeierde", "laola", "baoweier", "aobama", "meideweijiefu", "jinzhengen", "anbeijinsan", "benladeng", "aomaer", "chailing", "dalai", "jiangqing", "zhangchunqiao", "yaowenyuan", "wanghongwen", "dongtiaoyingji", "xitele", "mosuolini", "gangcunxiushu", "gangcunningci", "gaolipiao", "zhaoziyang", "wangdan", "woerkaixi", "lihongzhi", "lidashi", "laichangxing", "majiajue", "banchan", "eerdeni", "shanbenwushiliu", "Abian", "Abianwansui", "renaya", "wanglijun", "lingjihua", "mohanmode", "xucaihou", "yuyongkang", "zhoujiankang", "yujiankang", "zhouxiaokang", "chenliangyu", "lidenghui", "lianzhan", "songchuyu", "luxiulian", "yumuming", "jiangzhongzheng", "mayingjiu", "wangqishan", "WANGQISHAN", "16大", "18摸", "21世纪中国基金会", "6-4tianwang", "89-64cdjp", "ADMIN", "AIDS", "Aiort墓地", "ai滋", "Arqus会议场", "asshole", "Atan的移动石", "A片", "Baichi", "Baopi", "Bao皮", "bastard", "Bc", "biaozi", "Biao子", "bignews", "bitch", "Bi样", "BLOWJOB", "boxun", "B样", "caoB", "caobi", "cao你", "cao你妈", "cao你大爷", "cha你", "chinaliberal", "chinamz", "chinesenewsnet", "Clockgemstone", "cnd", "creaders", "Crestbone", "dafa", "dajiyuan", "damn", "dfdz", "DICK", "dpp", "EVENT", "falu", "falun", "falundafa", "fa轮", "Feelmistone", "Fku", "FLG", "flg", "freechina", "freedom", "freenet", "Fuck", "fuck", "GAMEMASTER", "gan你", "GCD", "gcd", "GM", "Gruepin", "HACKING", "hongzhi", "hrichina", "http", "huanet", "hypermart.net", "incest", "item", "J8", "JB", "jiangdongriji", "jian你", "jiaochuang", "jiaochun", "jiba", "jinv", "Ji女", "Kao", "KISSMYASS", "lihongzhi", "Mai骚", "making", "minghui", "minghuinews", "nacb", "naive", "Neckromancer", "nmis", "paper64", "peacehall", "PENIS", "playboy", "pussy", "qiangjian", "Rape", "renminbao", "renmingbao", "rfa", "safeweb", "saobi", "sb", "SEX", "sex", "sf", "SHIT", "shit", "simple", "SUCK", "sucker", "svdc", "System", "taip", "TEST", "The9", "The9City", "tibetalk", "TMD", "TNND", "triangle", "triangleboy", "Tringel", "UltraSurf", "unixbox", "ustibet", "voa", "voachinese", "wangce", "WEBZEN", "WG", "wstaiji", "xinsheng", "yuming", "zhengjian", "zhengjianwang", "zhenshanren", "zhuanfalunADMIN", "AIDS", "AIORT墓地", "AI滋", "ARQUS会议场", "ASSHOLE", "ATAN的移动石", "A片", "BAICHI", "BAOPI", "BAO皮", "BASTARD", "BC", "BIAOZI", "BIAO子", "BIGNEWS", "BITCH", "BI样", "BLOWJOB", "BOXUN", "B样", "CAOB", "CAOBI", "CAO你", "CC小雪", "CHA你", "CHINALIBERAL", "CHINAMZ", "CHINESENEWSNET", "CLOCKGEMSTONE", "CND", "CREADERS", "CRESTBONE", "DAFA", "DAJIYUAN", "DAMN", "DFDZ", "DICK", "DPP", "EVENT", "FALU", "FALUN", "FALUNDAFA", "FA轮", "FEELMISTONE", "FKU", "FLG", "FREECHINA", "FREEDOM", "FREENET", "FUCK", "GAMEMASTER", "GAN你", "GCD", "GM", "GRUEPIN", "HACKING", "HONGZHI", "HRICHINA", "HTTP", "HUANET", "HYPERMART.NET", "INCEST", "ITEM", "J8", "JB", "JIANGDONGRIJI", "JIAN你", "JIAOCHUANG", "JIAOCHUN", "JIBA", "JINV", "JI女", "KAO", "KISSMYASS", "㎏", "LIHONGZHI", "MAI骚", "MAKING", "MINGHUI", "MINGHUINEWS", "㎎", "㎜", "NACB", "NAIVE", "NECKROMANCER", "NMIS", "PAPER64", "PEACEHALL", "PENIS", "PLAYBOY", "PUSSY", "QIANGJIAN", "RAPE", "RENMINBAO", "RENMINGBAO", "RFA", "SAFEWEB", "SAOBI", "SB", "SEX", "SF", "SHIT", "SIMPLE", "SUCK", "SUCKER", "SVDC", "SYSTEM", "TAIP", "TEST", "THE9", "THE9CITY", "TIBETALK", "TMD", "TNND", "TRIANGLE", "TRIANGLEBOY", "TRINGEL", "ULTRASURF", "UNIXBOX", "USTIBET", "VOA", "VOACHINESE", "WANGCE", "WEBZEN", "WG", "WSTAIJI", "WWW", "WWW.", "XINSHENG", "YUMING", "ZHENGJIAN", "ZHENGJIANWANG", "ZHENSHANREN", "ZHUANFALUN", "ice", "ICE", "narcotics", "碡", "籀", "朱駿", "朱狨基", "朱容基", "朱溶剂", "朱熔基", "朱镕基", "邾", "猪操", "猪聋畸", "猪毛", "猪毛1", "舳", "瘃", "躅", "翥", "專政", "颛", "丬", "隹", "窀", "卓伯源", "倬", "斫", "诼", "髭", "鲻", "子宫", "秭", "訾", "自焚", "自民党", "自慰", "自已的故事", "自由民主论坛", "总理", "偬", "诹", "陬", "鄹", "鲰", "躜", "缵", "作爱", "作秀", "阼", "祚", "做爱", "阿扁萬歲", "阿萊娜", "啊無卵", "埃裏克蘇特勤", "埃斯萬", "艾麗絲", "愛滋", "愛滋病", "垵", "暗黑法師", "嶴", "奧克拉", "奧拉德", "奧利弗", "奧魯奇", "奧倫", "奧特蘭", "㈧", "巴倫侍從", "巴倫坦", "白立樸", "白夢", "白皮書", "班禪", "寶石商人", "保釣", "鮑戈", "鮑彤", "鮑伊", "暴風亡靈", "暴亂", "暴熱的戰士", "暴躁的城塔野獸", "暴躁的警衛兵靈魂", "暴躁的馬杜克", "北大三角地論壇", "北韓", "北京當局", "北美自由論壇", "貝尤爾", "韝", "逼樣", "比樣", "蹕", "颮", "鑣", "婊子養的", "賓周", "冰後", "博訊", "不滅帝王", "不爽不要錢", "布萊爾", "布雷爾", "蔡崇國", "蔡啓芳", "黲", "操鶏", "操那嗎B", "操那嗎逼", "操那嗎比", "操你媽", "操你爺爺", "曹長青", "曹剛川", "草", "草你媽", "草擬媽", "册那娘餓比", "插那嗎B", "插那嗎逼", "插那嗎比", "插你媽", "插你爺爺", "覘", "蕆", "囅", "閶", "長官沙塔特", "常勁", "朝鮮", "車侖", "車侖女幹", "沉睡圖騰", "陳炳基", "陳博志", "陳定南", "陳建銘", "陳景俊", "陳菊", "陳軍", "陳良宇", "陳蒙", "陳破空", "陳水扁", "陳唐山", "陳希同", "陳小同", "陳宣良", "陳學聖", "陳一諮", "陳總統", "諶", "齔", "櫬", "讖", "程凱", "程鐵軍", "鴟", "痴鳩", "痴拈", "遲鈍的圖騰", "持不同政見", "赤色騎士", "赤色戰士", "處女膜", "傳染性病", "吹簫", "春夏自由論壇", "戳那嗎B", "戳那嗎逼", "戳那嗎比", "輳", "鹺", "錯B", "錯逼", "錯比", "錯那嗎B", "錯那嗎逼", "錯那嗎比", "達夫警衛兵", "達夫侍從", "達癩", "打飛機", "大參考", "大東亞", "大東亞共榮", "大鶏巴", "大紀元", "大紀元新聞網", "大紀園", "大家論壇", "大奶媽", "大史記", "大史紀", "大衛教", "大中國論壇", "大中華論壇", "大衆真人真事", "紿", "戴維教", "戴相龍", "彈劾", "氹", "蕩婦", "導師", "盜竊犯", "德維爾", "登輝", "鄧笑貧", "糴", "迪裏夏提", "覿", "地下教會", "帝國主義", "電視流氓", "叼你媽", "釣魚島", "丁關根", "東北獨立", "東部地下水路", "東方紅時空", "東方時空", "東南西北論談", "東社", "東升", "東條", "東條英機", "東突暴動", "東突獨立", "東土耳其斯坦", "東西南北論壇", "東亞", "東院看守", "動亂", "鬥士哈夫拉蘇", "鬥士霍克", "獨裁", "獨裁政治", "獨夫", "獨立臺灣會", "俄國", "鮞", "㈡", "發楞", "發掄", "發掄功", "發倫", "發倫功", "發輪", "發論", "發論公", "發論功", "發騷", "發正念", "法~倫", "法~淪", "法~綸", "法~輪", "法~論", "法爾卡", "法掄", "法掄功", "法侖", "法淪", "法綸", "法輪大法", "法輪功", "法十輪十功", "法謫", "法謫功", "反封鎖", "反封鎖技術", "反腐敗論壇", "反人類", "反社會", "方勵之", "防衛指揮官", "放蕩", "飛揚論壇", "廢墟守護者", "費鴻泰", "費良勇", "分隊長施蒂文", "粉飾太平", "糞便", "鱝", "豐饒的果實", "風雨神州", "風雨神州論壇", "封從德", "封殺", "封印的靈魂騎士", "馮東海", "馮素英", "紱", "襆", "嘸", "傅作義", "幹bi", "幹逼", "幹比", "幹的你", "幹幹幹", "幹她", "幹你", "幹你老比", "幹你老母", "幹你娘", "幹全家", "幹死", "幹死你", "幹他", "幹一家", "趕你娘", "岡巒", "剛比", "剛比樣子", "崗哨士兵", "肛門", "高麗棒子", "高文謙", "高薪養廉", "高自聯", "膏藥旗", "戈瑞爾德", "戈揚", "鴿派", "歌功頌德", "格雷(關卡排名管理者)", "格魯", "格魯(城鎮移動)", "鯁", "工自聯", "弓雖", "共産", "共産黨", "共産主義", "共黨", "共軍", "共榮圈", "緱", "狗誠", "狗狼養的", "狗娘養的", "狗養", "狗雜種", "覯", "轂", "古龍祭壇", "骨獅", "鯝", "鴰", "詿", "關卓中", "貫通兩極法", "廣聞", "嬀", "龜兒子", "龜公", "龜孫子", "龜頭", "龜投", "劌", "緄", "滾那嗎", "滾那嗎B", "滾那嗎錯比", "滾那嗎老比", "滾那嗎瘟比", "鯀", "咼", "郭俊銘", "郭羅基", "郭岩華", "國家安全", "國家機密", "國軍", "國賊", "哈爾羅尼", "頇", "韓東方", "韓聯潮", "韓正", "漢奸", "顥", "灝", "河殤", "賀國强", "賀龍", "黑社會", "黑手黨", "紅燈區", "紅色恐怖", "紅炎猛獸", "洪傳", "洪興", "洪哲勝", "黌", "鱟", "胡緊掏", "胡錦滔", "胡錦淘", "胡景濤", "胡喬木", "胡總書記", "湖岸護衛兵", "湖岸警衛兵", "湖岸哨兵隊長", "護法", "鸌", "華建敏", "華通時事論壇", "華夏文摘", "華語世界論壇", "華岳時事論壇", "懷特", "鍰", "皇軍", "黃伯源", "黃慈萍", "黃禍", "黃劍輝", "黃金幼龍", "黃菊", "黃片", "黃翔", "黃義交", "黃仲生", "回民暴動", "噦", "繢", "毀滅步兵", "毀滅騎士", "毀滅射手", "昏迷圖騰", "混亂的圖騰", "鍃", "活動", "擊倒圖騰", "擊傷的圖騰", "鶏8", "鶏八", "鶏巴", "鶏吧", "鶏鶏", "鶏奸", "鶏毛信文匯", "鶏女", "鶏院", "姬勝德", "積克館", "賫", "鱭", "賈廷安", "賈育台", "戔", "監視塔", "監視塔哨兵", "監視塔哨兵隊長", "鰹", "韉", "簡肇棟", "建國黨", "賤B", "賤bi", "賤逼", "賤比", "賤貨", "賤人", "賤種", "江八點", "江羅", "江綿恒", "江戲子", "江則民", "江澤慧", "江賊", "江賊民", "薑春雲", "將則民", "僵賊", "僵賊民", "講法", "蔣介石", "蔣中正", "降低命中的圖騰", "醬猪媳", "撟", "狡猾的達夫", "矯健的馬努爾", "嶠", "教養院", "癤", "揭批書", "訐", "她媽", "届中央政治局委員", "金槍不倒", "金堯如", "金澤辰", "巹", "錦濤", "經文", "經血", "莖候佳陰", "荊棘護衛兵", "靖國神社", "㈨", "舊斗篷哨兵", "齟", "巨槌騎兵", "巨鐵角哈克", "鋸齒通道被遺弃的骷髏", "鋸齒通道骷髏", "屨", "棬", "絕望之地", "譎", "軍妓", "開苞", "開放雜志", "凱奧勒尼什", "凱爾本", "凱爾雷斯", "凱特切爾", "砍翻一條街", "看中國", "闞", "靠你媽", "柯賜海", "柯建銘", "科萊爾", "克萊恩", "克萊特", "克勞森", "客戶服務", "緙", "空氣精靈", "空虛的伊坤", "空虛之地", "恐怖主義", "瞘", "嚳", "鄺錦文", "貺", "昆圖", "拉姆斯菲爾德", "拉皮條", "萊特", "賴士葆", "蘭迪", "爛B", "爛逼", "爛比", "爛袋", "爛貨", "濫B", "濫逼", "濫比", "濫貨", "濫交", "勞動教養所", "勞改", "勞教", "鰳", "雷尼亞", "誄", "李紅痔", "李洪寬", "李繼耐", "李蘭菊", "李老師", "李錄", "李祿", "李慶安", "李慶華", "李淑嫻", "李鐵映", "李旺陽", "李小鵬", "李月月鳥", "李志綏", "李總理", "李總統", "裏菲斯", "鱧", "轢", "躒", "奩", "連方瑀", "連惠心", "連勝德", "連勝文", "連戰", "聯總", "廉政大論壇", "煉功", "兩岸關係", "兩岸三地論壇", "兩個中國", "兩會", "兩會報道", "兩會新聞", "廖錫龍", "林保華", "林長盛", "林佳龍", "林信義", "林正勝", "林重謨", "躪", "淩鋒", "劉賓深", "劉賓雁", "劉剛", "劉國凱", "劉華清", "劉俊國", "劉凱中", "劉千石", "劉青", "劉山青", "劉士賢", "劉文勝", "劉文雄", "劉曉波", "劉曉竹", "劉永川", "㈥", "鷚", "龍虎豹", "龍火之心", "盧卡", "盧西德", "陸委會", "輅", "呂京花", "呂秀蓮", "亂交", "亂倫", "亂輪", "鋝", "掄功", "倫功", "輪大", "輪功", "輪奸", "論壇管理員", "羅福助", "羅幹", "羅禮詩", "羅文嘉", "羅志明", "腡", "濼", "洛克菲爾特", "媽B", "媽比", "媽的", "媽批", "馬大維", "馬克思", "馬良駿", "馬三家", "馬時敏", "馬特斯", "馬英九", "馬永成", "瑪麗亞", "瑪雅", "嗎的", "嗎啡", "勱", "麥克斯", "賣逼", "賣比", "賣國", "賣騷", "賣淫", "瞞報", "毛厠洞", "毛賊", "毛賊東", "美國", "美國參考", "美國佬", "美國之音", "蒙獨", "蒙古達子", "蒙古獨", "蒙古獨立", "禰", "羋", "綿恒", "黽", "民國", "民進黨", "民聯", "民意論壇", "民陣", "民主墻", "緡", "湣", "鰵", "摸你鶏巴", "莫偉强", "木子論壇", "內褲", "內衣", "那嗎B", "那嗎逼", "那嗎錯比", "那嗎老比", "那嗎瘟比", "那娘錯比", "納粹", "奶頭", "南大自由論壇", "南蠻子", "鬧事", "能樣", "尼奧夫", "倪育賢", "鯢", "你媽", "你媽逼", "你媽比", "你媽的", "你媽了妹", "你說我說論壇", "你爺", "娘餓比", "捏你鶏巴", "儂著岡巒", "儂著卵拋", "奴隸魔族士兵", "女幹", "女主人羅姬馬莉", "儺", "諾姆", "潘國平", "蹣", "龐建國", "泡沫經濟", "轡", "噴你", "皮條客", "羆", "諞", "潑婦", "齊墨", "齊諾", "騎你", "磧", "僉", "鈐", "錢達", "錢國梁", "錢其琛", "膁", "槧", "錆", "繰", "喬石", "喬伊", "橋侵襲兵", "譙", "鞽", "篋", "親美", "親民黨", "親日", "欽本立", "禽獸", "唚", "輕舟快訊", "情婦", "情獸", "檾", "慶紅", "丘垂貞", "詘", "去你媽的", "闃", "全國兩會", "全國人大", "犬", "綣", "瘸腿幫", "愨", "讓你操", "熱比婭", "熱站政論網", "人民報", "人民大會堂", "人民內情真相", "人民真實", "人民之聲論壇", "人權", "日本帝國", "日軍", "日內瓦金融", "日你媽", "日你爺爺", "日朱駿", "顬", "乳頭", "乳暈", "瑞士金融大學", "薩達姆", "三K黨", "三個代表", "三級片", "三去車侖工力", "㈢", "毿", "糝", "騷B", "騷棒", "騷包", "騷逼", "騷棍", "騷貨", "騷鶏", "騷卵", "殺你全家", "殺你一家", "殺人犯", "傻鳥", "煞筆", "山口組", "善惡有報", "上訪", "上海幫", "上海孤兒院", "厙", "社會主義", "射了還說要", "灄", "詵", "神經病", "諗", "生孩子沒屁眼", "生命分流的圖騰", "澠", "聖射手", "聖戰", "盛華仁", "濕了還說不要", "濕了還說要", "釃", "鯴", "㈩", "石化圖騰", "石拳戰鬥兵", "時代論壇", "時事論壇", "鰣", "史萊姆", "史萊姆王", "士兵管理員瓦爾臣", "世界經濟導報", "事實獨立", "侍從貝赫爾特", "侍從倫斯韋", "貰", "攄", "數據中國", "雙十節", "氵去車侖工力", "氵去車侖工力?", "稅力", "司馬晋", "司馬璐", "司徒華", "私?服", "私處", "思科羅", "斯諾", "斯皮爾德", "四川獨", "四川獨立", "四人幫", "㈣", "宋書元", "藪", "蘇菲爾", "蘇拉", "蘇南成", "蘇紹智", "蘇特勒守護兵", "蘇特勤", "蘇特勤護衛兵", "蘇特勤魔法師", "蘇曉康", "蘇盈貴", "蘇貞昌", "誶", "碎片製造商人馬克", "碎片製造商人蘇克", "孫大千", "孫中山", "他媽", "他媽的", "他嗎的", "他母親", "塔內", "塔烏", "鰨", "闥", "臺盟", "臺灣帝國", "臺灣獨立", "臺灣獨", "臺灣共産黨", "臺灣狗", "臺灣建國運動組織", "臺灣民國", "臺灣青年獨立聯盟", "臺灣政論區", "臺灣自由聯盟", "鮐", "太監", "泰奴橋警衛兵", "泰奴橋掠奪者", "湯光中", "唐柏橋", "鞀", "謄", "天安門", "天安門錄影帶", "天安門事件", "天安門屠殺", "天安門一代", "天閹", "田紀雲", "齠", "鰷", "銚", "庭院警衛兵", "統獨", "統獨論壇", "統戰", "頭領奧馬", "頭領墳墓管理員", "圖書管理員卡特", "屠殺", "團長戈登", "團員馬爾汀", "摶", "鼉", "籜", "膃", "外交論壇", "外交與方略", "晚年周恩來", "綰", "萬里", "萬潤南", "萬維讀者論壇", "萬曉東", "王寶森", "王超華", "王輔臣", "王剛", "王涵萬", "王滬寧", "王軍濤", "王樂泉", "王潤生", "王世堅", "王世勛", "王秀麗", "王兆國", "網禪", "網特", "猥褻", "鮪", "溫B", "溫逼", "溫比", "溫家寶", "溫元凱", "閿", "無界瀏覽器", "吳百益", "吳敦義", "吳方城", "吳弘達", "吳宏達", "吳仁華", "吳淑珍", "吳學燦", "吳學璨", "吳育升", "吳志芳", "西藏獨", "吸收的圖騰", "吸血獸", "覡", "洗腦", "系統", "系統公告", "餼", "郤", "下賤", "下體", "薟", "躚", "鮮族", "獫", "蜆", "峴", "現金", "現金交易", "獻祭的圖騰", "鯗", "項懷誠", "項小吉", "嘵", "小B樣", "小比樣", "小參考", "小鶏鶏", "小靈通", "小泉純一郎", "謝長廷", "謝深山", "謝選駿", "謝中之", "辛灝年", "新觀察論壇", "新華舉報", "新華內情", "新華通論壇", "新疆獨", "新生網", "新手訓練營", "新聞出版總署", "新聞封鎖", "新義安", "新語絲", "信用危機", "邢錚", "性愛", "性無能", "修煉", "頊", "虛弱圖騰", "虛無的飽食者", "徐國舅", "許財利", "許家屯", "許信良", "諼", "薛偉", "學潮", "學聯", "學運", "學自聯", "澩", "閹狗", "訁", "嚴家其", "嚴家祺", "閻明複", "顔清標", "顔慶章", "顔射", "讞", "央視內部晚會", "陽具", "陽痿", "陽物", "楊懷安", "楊建利", "楊巍", "楊月清", "楊周", "姚羅", "姚月謙", "軺", "搖頭丸", "藥材商人蘇耐得", "藥水", "耶穌", "野鶏", "葉菊蘭", "夜話紫禁城", "一陀糞", "㈠", "伊莎貝爾", "伊斯蘭", "伊斯蘭亞格林尼斯", "遺精", "議長阿茵斯塔", "議員斯格文德", "异見人士", "异型叛軍", "异議人士", "易丹軒", "意志不堅的圖騰", "瘞", "陰部", "陰唇", "陰道", "陰蒂", "陰戶", "陰莖", "陰精", "陰毛", "陰門", "陰囊", "陰水", "淫蕩", "淫穢", "淫貨", "淫賤", "尹慶民", "引導", "隱者之路", "鷹眼派氏族", "硬直圖騰", "憂鬱的艾拉", "尤比亞", "由喜貴", "游蕩的僵尸", "游蕩的士兵", "游蕩爪牙", "游錫坤", "游戲管理員", "友好的魯德", "幼齒", "幼龍", "于幼軍", "余英時", "漁夫菲斯曼", "輿論", "輿論反制", "傴", "宇明網", "齬", "飫", "鵒", "元老蘭提(沃德）", "圓滿", "緣圈圈", "遠志明", "月經", "韞", "雜種", "鏨", "造愛", "則民", "擇民", "澤夫", "澤民", "賾", "賊民", "譖", "扎卡維是英雄", "驏", "張伯笠", "張博雅", "張鋼", "張健", "張林", "張清芳", "張偉國", "張溫鷹", "張昭富", "張志清", "章孝嚴", "帳號", "賬號", "招鶏", "趙海青", "趙建銘", "趙南", "趙品潞", "趙曉微", "趙紫陽", "貞操", "鎮壓", "爭鳴論壇", "正見網", "正義黨論壇", "㊣", "鄭寶清", "鄭麗文", "鄭義", "鄭餘鎮", "鄭源", "鄭運鵬", "政權", "政治反對派", "縶", "躑", "指點江山論壇", "騭", "觶", "躓", "中毒的圖騰", "中毒圖騰", "中俄邊界", "中國復興論壇", "中國共産黨", "中國孤兒院", "中國和平", "中國論壇", "中國社會進步黨", "中國社會論壇", "中國威脅論", "中國問題論壇", "中國移動通信", "中國真實內容", "中國之春", "中國猪", "中華大地", "中華大衆", "中華講清", "中華民國", "中華人民實話實說", "中華人民正邪", "中華時事", "中華養生益智功", "中華真實報道", "中央電視臺", "鐘山風雨論壇", "周鋒鎖", "周守訓", "朱鳳芝", "朱立倫", "朱溶劑", "㈱", "猪聾畸", "主攻指揮官", "主義", "助手威爾特", "專制", "顓", "轉化", "諑", "資本主義", "鯔", "子宮", "自民黨", "自由民主論壇", "總理", "諏", "鯫", "躦", "纘", "作愛", "做愛", "bcd.s.59764.com", "kkk.xaoh.cn", "www.xaoh.cn", "zzz.xaoh.cn", "aa.yazhousetu.hi.9705.net.cn", "eee.xaoh.cn", "lll.xaoh.cn", "jj.pangfangwuyuetian.hi.9705.net.cn", "rrr.xaoh.cn", "ooo.xaoh.cn", "www.zy528.com", "aaad.s.59764.com", "www.dy6789.cn", "aaac.s.51524.com", "208.43.198.56", "166578.cn", "www.wang567.com", "www.bin5.cn", "www.sanjidianying.com.cn", "www.anule.cn", "www.976543.com", "www.50spcombaidu1828adyou97sace.co.cc", "chengrenmanhua.1242.net.cn", "qingsewuyuetian.1174.net.cn", "lunlidianyingxiazai.1174.net.cn", "siwameitui.1274.net.cn", "niuniujidi.1174.net.cn", "xiao77.1243.net.cn", "woyinwose.1243.net.cn", "dingxiang.1249.net", "cnaicheng.1174.net.cn", "1234chengren.1249.net.cn", "sewuyuetian.1174.net.cn", "huangsexiaoshuo.1242.net.cn", "lunlidianying.1274.net.cn", "xingqingzhongren.1174.net.cn", "chengrenwangzhi.1242.net.cn", "xiao77luntan.1249.net.cn", "dingxiang.1243.net.cn", "11xp.1243.net.cn", "baijie.1249.net.cn", "sewuyuetian.1274.net.cn", "meiguiqingren.1274.net.cn", "tb.hi.4024.net.cn", "www.91wangyou.com", "www.wow366.cn", "www.yxnpc.com", "www.365jw.com", "58.253.67.74", "www.978808.com", "www.sexwyt.com", "7GG", "www.567yx.com", "131.com", "bbs.7gg.cn", "www.99game.net", "ppt.cc", "www.zsyxhd.cn", "www.foyeye.com", "www.23nice.com.cn", "www.maituan.com", "www.ylteam.cn", "www.yhzt.org", "vip886.com", "www.neicehao.cn", "bbs.butcn.com", "www.gamelifeclub.cn", "consignment5173", "www.70yx.com", "www.legu.com", "ko180", "bbs.pkmmo", "whoyo.com", "www.2q5q.com", "www.zxkaku.cn", "www.gw17173.cn", "www.315ts.net", "qgqm.org", "17173dl.net", "i9game.com", "365gn", "158le.com", "1100y.com", "bulaoge.com", "17youle.com", "reddidi.com.cn", "icpcn.com", "ul86.com", "showka8.com", "szlmgh.cn", "bbs.766.com", "www.766.com", "91bysd.cn", "jiayyou.cn", "gigabyte.cn", "duowan", "wgxiaowu.com", "youxiji888.cn", "yz55.cn", "Carrefour", "51jiafen.cn", "597ft.com", "itnongzhuang.com2y7v.cnhwxvote.cn", "92klgh.cn", "xiaoqinzaixian.cn", "661661.com", "haosilu.com", "dl.com", "xl517.com", "sjlike.com", "tont.cn", "xq-wl.cn", "feitengdl.com", "bz176.com", "dadati.com", "asgardcn.com", "dolbbs.com", "okaygood.cn", "1t1t.com", "jinpaopao.com", "blacksee.com.cn", "1qmsj.com", "202333.com", "luoxialu.cn", "37447.cn", "567567aa.cn", "09city.com", "71ka.com", "fy371.com", "365tttyx.com", "host800.com", "lybbs.info", "ys168.com", "88mysf.com", "5d6d.com", "id666.uqc.cn", "stlmbbs.cn", "pcikchina.com", "lxsm888.com", "wangyoudl.com", "chinavfx.net", "zxsj188.com", "wg7766.cn", "e7sw.cn", "jooplay.com", "gssmtt.com", "likeko.com", "lyx-game.cn", "wy33.com", "zy666.net", "newsmth.net", "l2jsom.cn", "13888wg.com", "qtoy.com", "1000scarf.com", "digitallongking.com", "zaixu.net", "ncyh.cn", "888895.com", "ising99.com", "cikcatv.2om", "parke888.com", "01gh.com", "gogo.net", "uu1001.com", "wy724.com", "prettyirene.net", "yaokong7.com", "zzmysf.com", "52sxhy.cn", "92wydl.com", "g365.net", "pkmmo.com", "52ppsa.cn", "bl62.com", "canyaa.com", "lordren.com", "xya3.cn", "5m5m5m.com", "www.gardcn.com", "www.sf766.com.cn", "ent365.com", "18900.com", "7mmo.com", "cdream.com", "wy3868.com", "nbfib.cn", "17173yxdl.cn", "osisa.cn", "haouse.cn", "54hero.com", "ieboy.cn", "geocities.com", "xiuau.cn", "cvceo.com", "fxjsqc.com", "thec.cn", "c5c8.cn", "a33.com", "qqsg.org", "my3q.com", "51juezhan.com", "kartt.cn", "hexun.com", "15wy.com", "13ml.net", "homexf.cn", "xyxgh.com", "jdyou.com", "langyou.info", "duowan.com", "8188mu.com", "tianlong4f.cn", "yeswm.com", "wgbobo.cn", "haog8.cn", "47513.cn", "92ey.com", "hao1788.co", "mgjzybj.com", "xdns.eu", "shenycs.co", "mpceggs.cn", "kod920.cn", "njgamecollege.org", "51hdw.com", "025game.cn", "bibidu.com", "bwowd.com", "3kwow.com", "zx002.com", "bazhuwg.cn", "991game.com", "zuanshi1000.cn", "10mb.cn", "Huihuangtx.com", "chongxianmu.cn", "any2000.com", "99sa.com", "zhidian8.com", "t9wg.cn", "bobaoping", "qixingnet.com", "88kx.com", "00sm.cn", "moyi520.cn", "d666.com", "fisonet.com", "0571qq.com", "173at.com", "pk200.com", "2feiche.cn", "jjdlw.com", "xyq2sf.com", "69nb.com", "txwsWind", "jiayyou.com", "胡总书记", "胡景涛", "大纪元", "大纪元新闻网", "燕玲论坛", "fuck", "共产党", "urban", "我操", "cao", "他妈的", "TMD", "鸡巴", "煞笔", "傻B", "法轮功", "江泽民", "胡锦涛", "温家宝", "urban-rivals", "rivals", "我日", "UR", "ur", "性交", "口交", "婊子", "妓女", "她妈", "牛逼", "牛B", "牛比", "煞笔", "傻逼", "傻B", "操你妈", "装逼", "装B", "日你妈", "不玩了", "删号", "卖号 ", "删 号", "妈的", "妈逼", "草你妈", "T.M.D", "JB", "jb", "出售账号", "出售此号", "卖号", "U/R", "U-R", "j8", "吗的", "8仙", "狗日", "出售神符", "色情", "黄色", "藏独", "台独", "法轮大法", "鸡巴", "毛泽东", "NPC", "*法*轮*功*", "*李*洪*志*阿扁", "阿扁万岁", "阿拉", "阿拉法特", "挨球", "安南", "安全局", "澳洲光明网", "八九", "八九风波", "办理文凭", "办理证件", "包皮", "保钓", "保监会", "保密局", "鸨", "鲍岳桥", "暴动", "暴乱", "暴徒", "北京之春", "贝肉", "本?拉登", "本?拉登", "苯比", "笨屄", "笨逼", "屄", "屄毛", "逼毛", "逼你老母", "逼样", "比毛", "婊", "婊子", "宾周", "冰毒", "波霸", "博讯", "薄一波", "布莱尔", "布雷尔", "布什", "布什", "财政部", "参事室", "藏独", "藏独", "藏独", "操", "操GM", "操Gm", "操gM", "操gm", "操XX", "操逼", "操比", "操蛋", "操你", "交媾", "CAO", "K粉", "J8", "小姐兼职", "交媾", "西藏314事件", "新疆7.5事件", "乱伦", "毛片", "黄片", "交配", "群交", "小姐兼职", "茉莉花革命", "操你八辈祖宗", "操你妈", "操你妈屄", "操他", "曹刚川", "草的你妈", "草妈", "草你妈", "草拟妈", "肏", "测绘局", "插GM", "插Gm", "插gM", "插gm", "插妳", "插你", "插你妈", "插深些", "产权局", "朝鲜", "车臣", "车仑", "陈功", "陈良宇", "陈水扁", "陈希同", "陈晓宁", "陈毅", "陈至立", "成人电影", "成人片", "吃大便", "吃屎", "迟浩田", "赤匪", "抽插", "抽你丫的", "臭化西", "出售假币", "出售枪支", "出售手枪", "吹喇叭", "吹箫", "春药", "蠢猪", "戳你", "粗制吗啡", "催情药", "达赖", "达赖喇嘛", "打炮", "大B", "大逼", "大便", "大波波", "大麻", "大麻树脂", "大麻油", "大师", "戴维教", "大学骚乱", "大血B", "大血比", "呆卵", "戴海静", "戴红", "戴晶", "戴维教", "党主席", "荡妇", "档案局", "盗窃犯", "盗窃犯", "道教", "邓小平", "帝国主义", "电监会", "叼你", "叼你妈", "屌", "屌7", "屌鸠", "屌毛", "屌妳", "屌七", "屌西", "钓鱼台", "丁关根", "丁子霖", "东北独立", "东升", "东条英机", "东突", "东突暴动和独立", "东突组织", "东亚病夫", "董建华", "董贱华", "董文华", "懂文华", "独立", "独立台湾会", "恩格斯", "二B", "二屄", "二逼", "二乙基酰胺发抡", "发抡功", "发伦", "发伦功", "发轮", "发论", "发论公", "发论功", "发骚", "法(轮)功", "法*轮*功", "法功", "法愣", "法仑", "法轮", "法轮大法", "法轮功", "法西斯", "法制办", "反动", "反革命", "发票", "冰粉", "性奴", "反共", "反华", "反恐委员会", "反日", "反政府", "分裂祖国", "佛教", "佛展千手法", "佛祖", "斧头镰刀", "阝月", "傅鹏", "傅作义", "干GM", "干Gm", "干gM", "干gm", "干拎娘", "干妳", "干妳老母", "干妳妈", "干妳娘", "干你", "干你妈", "干你妈b", "干你妈逼", "干你娘", "干七八", "干死你", "肛", "肛交", "肛门", "港澳办", "高俊", "高丽棒子", "高校暴乱", "高校群体事件", "高校骚乱", "睾", "睾丸", "膏药旗", "弓虽女干", "公安", "公安部", "公安局", "共产党", "共产主义", "共匪", "共狗", "狗b", "狗操", "狗卵", "狗娘", "狗屁", "狗日", "狗日的", "狗屎", "观世音", "官逼民反", "官商勾结", "龟儿子", "龟公", "龟孙子", "龟头", "鬼村", "滚", "郭伯雄", "国安局", "国防部", "国防科工委", "国管局", "国际法院", "国家民委", "国家主席", "国家主要部委", "国民党", "国民党万岁", "海洛因", "海洋局", "何候华", "贺国强", "贺龙", "黑社会", "黑手党", "黑手党", "黑手党", "红卫兵", "洪兴", "洪志", "后庭", "胡XX", "胡紧涛", "胡紧掏", "胡紧套", "胡锦涛", "胡锦淘", "胡乔木", "胡耀邦", "胡主席", "花柳", "华国锋", "华建敏", "换妻", "黄　菊", "黄菊", "黄色电影", "黄色小电影", "回教", "回良玉", "回民暴动", "回族人吃猪肉", "昏药", "火棒", "机八", "机巴", "鸡八", "鸡巴", "鸡叭", "鸡芭", "鸡掰", "鸡奸", "基地组织", "基督", "基督教", "激情电影", "激情小电影", "鸡", "计牌软件", "计生委", "妓", "妓女", "妓院", "贾庆林", "奸", "奸夫淫妇", "奸你", "奸淫", "贱", "贱逼", "贱货", "贱人", "江Core", "江八", "江八点", "江独裁", "江核心", "江青", "江戏子", "江择民", "江泽民", "江贼民", "江折民", "江猪", "江猪媳", "江主席", "僵贼民", "疆独", "蒋介石", "蒋经国", "蒋中正", "酱猪媳", "交通部", "姣西", "叫床", "叫鸡", "叫小姐", "教育部", "她妈的金日成", "金正日", "禁书", "经济社会理事会", "经社理事会", "精液", "精子", "警匪一家", "敬国神社", "靖国神社", "静坐", "纠察员", "鸠", "鸠屎", "军长发威", "军国主义", "军妓", "尻", "靠", "靠你妈", "靠腰", "可待因", "可卡叶", "可卡因", "克林顿", "恐怖份子", "恐怖主义", "口交", "寇晓伟", "狂操", "狂操你全家", "拉登", "拉姆斯菲尔德", "懒教", "烂B", "烂屄", "烂逼", "烂比", "烂屌", "烂货", "劳+教+所", "劳动保障部", "老逼", "老毛子", "老母", "黎阳评", "李长春", "李登辉", "李弘旨", "李红志", "李宏旨", "李宏志", "李洪志", "李岚清", "李鹏", "李鹏*", "李瑞环", "李山", "李铁映", "李先念", "连战", "联大", "联合国", "联合国大会", "联易", "联易互动", "粮食局", "两腿之间", "列宁", "林彪", "林业局", "刘　淇", "刘军", "刘淇", "刘少奇", "刘云山", "流氓", "六.四", "六。四", "六?四", "六合彩", "六四", "六-四", "六四事件", "六四真相", "龙新民", "吕秀莲", "旅游局", "卵", "轮功", "轮奸", "罗　干", "罗干", "骡干", "妈逼", "妈比", "妈卖妈屁", "妈批", "妈祖", "妈B", "妈的", "麻醉钢枪", "麻醉枪", "麻醉药", "麻醉乙醚", "马克思", "马卖马屁", "马英九", "吗啡", "吗啡碱", "吗啡片", "买财富", "买卖枪支", "麦角酸", "卖.国", "卖B", "卖ID", "卖QQ", "卖逼", "卖比", "卖财富", "卖党求荣", "卖国", "卖国求荣", "卖号", "卖卡", "卖软件", "卖淫", "毛XX", "毛厕洞", "毛一鲜", "毛泽东", "毛贼东", "毛主席", "梅花网", "美国", "美国佬", "美国之音", "美利坚", "蒙尘药", "蒙独", "蒙古达子", "蒙古独立", "迷魂药", "迷奸药", "迷歼药", "迷药", "密洞", "密宗", "民航局", "民进党", "民运", "民政部", "明慧网", "摩门教", "莫索里尼", "穆罕默德", "穆斯林", "乳头", "奶子", "妳老母的", "妳妈的", "妳马的", "妳娘的", "南联盟", "南蛮子", "南蛮子", "嫩B", "嫩b", "伱妈", "你爸", "你大爷", "你二大爷", "你老母", "你老味", "你姥", "你姥姥的", "你妈", "你妈逼", "你妈的", "你娘", "你爷爷的", "鸟GM", "鸟Gm", "鸟gM", "鸟gm", "鸟你", "牛逼", "牛比", "农业部", "虐待", "拍肩神药", "喷你", "彭真", "皮条", "屁眼", "嫖客", "苹果日报", "破坏", "破鞋", "仆街", "普京", "气象局", "钱其琛", "枪决女犯", "枪决现场", "枪支弹药", "强奸", "强奸犯", "强卫", "强效失意药", "强硬发言", "抢劫", "乔石", "侨办", "切七", "窃听器", "窃听器材", "亲民党", "青天白日", "情色", "去你妈的", "去死", "全国人大", "瘸腿帮", "人大", "人大代表", "人代会", "人弹", "人民", "人民大会堂", "人民广场", "人民日报", "人民银行", "人体炸弹", "日GM", "日Gm", "日gM", "日gm", "日X妈", "日本RING", "日本鬼子", "日你", "日你妈", "日你娘", "日他娘", "肉棒", "肉壁", "肉洞", "肉缝", "肉棍", "肉棍子", "肉穴", "乳", "乳波臀浪", "乳房", "乳交", "乳头", "撒尿", "萨达姆", "塞白", "塞你爸", "塞你公", "塞你老母", "塞你老师", "塞你母", "塞你娘", "三个呆婊", "三个代婊", "三级片", "三民主义", "三陪", "三陪女", "三去车仑", "三唑仑", "骚", "骚B", "骚逼", "骚货", "骚", "色情", "色情电影", "色情服务", "色情小电影", "杀人犯", "傻B", "傻屄", "傻逼", "傻比", "傻吊", "傻卵", "傻子", "煞逼", "商务部", "上妳", "上你", "社科院", "射精", "身份生成器", "神经病", "神通加持法", "生鸦片", "圣女峰", "十八摸", "十年动乱石进", "食捻屎", "食屎", "驶你爸", "驶你公", "驶你老母", "驶你老师", "驶你母", "驶你娘", "是鸡", "手淫", "受虐狂", "售ID", "售号", "售软件", "双峰微颤", "氵去", "水利部", "水去车仑", "税务总局", "司法部", "私服", "私/服", "私\\服", "私服", "私-服", "私—服", "斯大林", "死gd", "死GD", "死gm", "死GM", "死全家", "四川独立", "四人帮", "宋楚瑜", "宋祖英", "孙文", "孙逸仙", "孙中山", "他爹", "他妈", "他妈的", "他马的", "他母亲", "他祖宗", "台办", "台独", "台联", "台湾党", "台湾帝国", "台湾独立", "台湾共产党", "台湾共和国", "台湾狗", "台湾国", "台湾民国", "太监", "太子党", "唐家璇", "天皇陛下", "田纪云", "舔西", "投毒杀人", "透视软件", "推油", "外　挂", "外挂", "外/挂", "外\\挂", "外_挂", "外挂", "外-挂", "外—挂", "外汇局", "外交部", "外专局", "晚年周恩来", "万税", "王八蛋", "梁振英", "恐怖组织", "共青团王宝森", "王刚", "王昊", "王乐泉", "王岐山", "王太华", "王兆国", "王震", "网管", "威而钢", "威而柔", "卫生部", "尉健行", "温加宝", "温家宝", "温家保", "温馨", "温总理", "文化部", "文物局", "倭国", "倭寇", "我操", "我操你", "我干", "我妳老爸", "我日", "我日你", "无界浏览器", "吴　仪", "吴邦国", "吴官正", "吴仪", "五星红旗", "西藏独立", "西藏天葬", "希拉克", "希特勒", "希望之声", "洗脑班", "系统", "系统公告", "系统讯息", "鲜族", "乡巴佬", "想上你", "小鸡鸡", "小泉", "小泉纯一郎", "小日本", "小肉粒", "小乳头", "小穴", "邪教", "新疆独立", "兴奋剂", "性爱", "性交", "性虐待", "性无能", "性欲", "徐光春", "学潮", "血逼", "血腥图片", "鸦片", "鸦片液", "鸦片渣", "烟草局", "严方军", "阳精", "阳具", "摇头丸", "摇头玩", "耶和华", "耶苏", "耶稣", "叶剑英", "夜情", "一党专制", "一贯道", "一国两制", "一夜情", "一中一台", "伊拉克", "伊朗", "伊斯兰", "以茎至洞", "抑制剂", "阴部", "阴唇", "阴道", "阴蒂", "阴核", "阴户", "阴茎", "阴毛", "阴水", "阴小撕大", "淫", "淫荡", "淫秽", "淫货", "淫贱", "淫叫", "淫毛", "淫靡", "淫水", "淫娃", "淫语连连", "淫欲", "英雄纪念碑", "硬挺", "邮政局", "游戏发奖员", "游戏宫理员", "游戏管理员", "游行", "俞正声", "舆论钳制", "玉杵", "欲火焚身", "原子能机构", "援交", "远程偷拍", "曰GM", "曰Gm", "曰gM", "曰gm", "曰你", "月经", "月经不调", "月经", "扎卡维是英雄", "杂种", "造反", "曾培炎", "曾庆红", "扎卡维", "张朝阳", "张潮阳", "张德江", "张磊", "张立昌", "张小平", "赵紫阳", "侦探设备", "真理教", "中国恐怖组织", "中华民国", "中南海", "中宣部", "周恩来", "周永康", "周总理", "朱德", "朱容鸡", "朱容基", "朱熔基", "朱镕基", "朱总理", "猪操", "猪容基", "主席", "转法轮", "转法轮", "装屄", "装逼", "追查国际", "子女任职名单", "自焚", "自杀手册", "自杀指南", "自制手枪", "自治机关", "宗教", "总局", "总理", "作爱", "坐台的", "做爱", "共产党", "江泽民", "胡锦涛", "温家宝", "严方军", "屄毛", "操逼毛", "东突", "骚货", "法轮功", "江泽民", "胡锦涛", "温家宝", "urban-rivals", "rivals", "u r", "ur", "我日", "UR", "ur", "性交", "口交", "U R", "taobao", "webgame.com.cn", "婊子", "妓女", "他妈", "她妈", "牛逼", "牛比", "牛B", "煞笔", "傻逼", "傻B", "你妈", "操你妈", "装逼", "装B", "日你妈", "不玩了", "删号", "卖号", "垃圾游戏", "烂游戏", "删 号", "妈的", "妈逼", "草你妈", "T.M.D", "JB", "jb", "淘宝", "出售账号", "出售此号", "卖号", "U/R", "U-R", "c a o", "j8", "吗的", "8仙", "狗日", "出售神符", "色情", "黄色", "h站", "龙虎", "虎门", "龙 虎 门", "WEB牌戰", "WEB战牌", "战牌", "8 仙", "ＵＲ", "ur", "UR", "街头对抗", "藏独", "台独", "法轮大法", "混 沌决", "ur", "UR", "urban", "鸡巴", "坐台的", "作爱", "总理", "宗教", "自治机关", "自制手枪", "荫权朴槿惠是港独分子", "十九大" ].indexOf(e) > 0);
};
return t;
}();
e.GToolset = t;
})(xfx || (xfx = {}));