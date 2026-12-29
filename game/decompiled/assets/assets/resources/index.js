window.__require = function t(e, s, a) {
function n(c, o) {
if (!s[c]) {
if (!e[c]) {
var r = c.split("/");
r = r[r.length - 1];
if (!e[r]) {
var l = "function" == typeof __require && __require;
if (!o && l) return l(r, !0);
if (i) return i(r, !0);
throw new Error("Cannot find module '" + c + "'");
}
c = r;
}
var d = s[c] = {
exports: {}
};
e[c][0].call(d.exports, function(t) {
return n(e[c][1][t] || t);
}, d, d.exports, t, e, s, a);
}
return s[c].exports;
}
for (var i = "function" == typeof __require && __require, c = 0; c < a.length; c++) n(a[c]);
return n;
}({
alert: [ function(t, e) {
"use strict";
cc._RF.push(e, "cd8b5CSiShGrY0EwQ1WWwtl", "alert");
cc.Class({
extends: cc.Component,
properties: {
msg: cc.Label
},
start: function() {},
show: function(t) {
this.msg.string = t;
},
okClick: function() {
cc.log("onClick");
this.node.destroy();
}
});
cc._RF.pop();
}, {} ],
hotupdatelayer: [ function(t, e) {
"use strict";
cc._RF.push(e, "4b2c95AjNJMPZIpiNc31tkE", "hotupdatelayer");
cc.Class({
extends: cc.Component,
properties: {
_updating: !1,
_canRetry: !1,
_storagePath: "",
manifestUrl: {
type: cc.Asset,
default: null
},
callback: !1
},
enterApp: function() {
cc.find("Canvas/hotupdatelayer").removeFromParent();
this.callback();
},
checkCb: function(t) {
cc.log("Check Code: " + t.getEventCode());
switch (t.getEventCode()) {
case jsb.EventAssetsManager.ERROR_NO_LOCAL_MANIFEST:
cc.log("错误的manifest文件");
cc.find("Canvas/hotupdatelayer/tips/label").getComponent(cc.Label).string = "没有找到配置文件";
break;

case jsb.EventAssetsManager.ERROR_DOWNLOAD_MANIFEST:
case jsb.EventAssetsManager.ERROR_PARSE_MANIFEST:
cc.log("没法下载配置文件");
cc.find("Canvas/hotupdatelayer/tips/label").getComponent(cc.Label).string = "没法下载配置文件";
cc.find("Canvas/hotupdatelayer").setPosition(-3e3, -3e3);
this.enterApp();
break;

case jsb.EventAssetsManager.ALREADY_UP_TO_DATE:
cc.log("已经是最新版本了");
cc.find("Canvas/hotupdatelayer/tips/label").getComponent(cc.Label).string = "已经是最新版本了";
cc.find("Canvas/hotupdatelayer").setPosition(-3e3, -3e3);
this.enterApp();
break;

case jsb.EventAssetsManager.NEW_VERSION_FOUND:
cc.log("检测到新的更新,点击确定开始更新");
cc.find("Canvas/hotupdatelayer/tips/label").getComponent(cc.Label).string = "检测到新的更新,准备更新......";
var e = this;
setTimeout(function() {
e.hotUpdate();
}, 100);
break;

default:
return;
}
cc.eventManager.removeListener(this._checkListener);
this._checkListener = null;
this._updating = !1;
},
ToUpdate: function() {
cc.eventManager.removeListener(this._checkListener);
this._checkListener = null;
this._updating = !1;
this.hotUpdate();
cc.find("Canvas/upgradetips").setPosition(-3e3, -3e3);
cc.find("Canvas/upgradeing").setPosition(0, 0);
},
updateCb: function(t) {
var e = !1, s = !1;
console.log("update Code : " + t.getEventCode());
switch (t.getEventCode()) {
case jsb.EventAssetsManager.ERROR_NO_LOCAL_MANIFEST:
cc.find("Canvas/hotupdatelayer/tips/label").getComponent(cc.Label).string = "没有找到本地配置文件";
s = !0;
break;

case jsb.EventAssetsManager.UPDATE_PROGRESSION:
cc.find("Canvas/hotupdatelayer/tips/ConfirmUpdate").setPosition(-3e4, -3e4);
cc.find("Canvas/hotupdatelayer/tips/progressBar").opacity = 255;
var a = 0;
(a = parseInt(100 * t.getPercent())) < 1 && (a = 0);
t.getMessage();
if (a > 0) {
cc.find("Canvas/hotupdatelayer/tips/label").getComponent(cc.Label).string = "正在更新...... " + a.toString() + "%";
cc.find("Canvas/hotupdatelayer/tips/progressBar").getComponent(cc.ProgressBar).progress = parseFloat(t.getPercent());
} else cc.find("Canvas/hotupdatelayer/tips/label").getComponent(cc.Label).string = "正在更新...... ";
break;

case jsb.EventAssetsManager.ERROR_DOWNLOAD_MANIFEST:
case jsb.EventAssetsManager.ERROR_PARSE_MANIFEST:
cc.find("Canvas/hotupdatelayer/tips/label").getComponent(cc.Label).string = "没法下载远程配置文件";
s = !0;
break;

case jsb.EventAssetsManager.ALREADY_UP_TO_DATE:
cc.find("Canvas/hotupdatelayer/tips/label").getComponent(cc.Label).string = "当前已经是最新版本";
cc.find("Canvas/hotupdatelayer").setPosition(-3e3, -3e3);
s = !0;
this.enterApp();
break;

case jsb.EventAssetsManager.UPDATE_FINISHED:
cc.find("Canvas/hotupdatelayer/tips/label").getComponent(cc.Label).string = "更新成功,准备重新启动游戏";
e = !0;
break;

case jsb.EventAssetsManager.UPDATE_FAILED:
cc.game.restart();
this._updating = !1;
this._canRetry = !0;
break;

case jsb.EventAssetsManager.ERROR_UPDATING:
case jsb.EventAssetsManager.ERROR_DECOMPRESS:
cc.game.restart();
}
if (s) {
this._am.setEventCallback(null);
this._updateListener = null;
this._updating = !1;
}
if (e) {
var n = this;
setTimeout(function() {
n._am.setEventCallback(null);
n._updateListener = null;
var t = jsb.fileUtils.getSearchPaths(), e = n._am.getLocalManifest().getSearchPaths();
Array.prototype.unshift.apply(t, e);
cc.sys.localStorage.setItem("HotUpdateSearchPaths", JSON.stringify(t));
jsb.fileUtils.setSearchPaths(t);
xfx.GStorage.set("arrowRight", !1);
cc.audioEngine.stopAll();
setTimeout(function() {
cc.game.restart();
}, 100);
}, 2e3);
}
},
loadCustomManifest: function() {
cc.find("Canvas/hotupdatelayer/tips/label").string = "loadCustomManifest";
if (this._am.getState() === jsb.AssetsManager.State.UNINITED) {
var t = new jsb.Manifest(customManifestStr, this._storagePath);
this._am.loadLocalManifest(t, this._storagePath);
cc.find("Canvas/hotupdatelayer/tips/label").string = "Using custom manifest";
}
},
retry: function() {
if (!this._updating && this._canRetry) {
this.panel.retryBtn.active = !1;
this._canRetry = !1;
this._am.downloadFailedAssets();
}
},
checkUpdate: function() {
if (this._updating) this.enterApp(); else {
if (this._am.getState() === jsb.AssetsManager.State.UNINITED) {
cc.log(this.manifestUrl.nativeUrl);
this._am.loadLocalManifest(this.manifestUrl.nativeUrl);
}
if (this._am.getLocalManifest() && this._am.getLocalManifest().isLoaded()) {
this._am.setEventCallback(this.checkCb.bind(this));
this._am.checkUpdate();
this._updating = !0;
} else this.enterApp();
}
},
hotUpdate: function() {
if (this._am && !this._updating) {
this._am.setEventCallback(this.updateCb.bind(this));
this._am.getState() === jsb.AssetsManager.State.UNINITED && this._am.loadLocalManifest(this.manifestUrl.nativeUrl);
this._failCount = 0;
this._am.update();
this._updating = !0;
}
},
show: function() {},
onLoad: function() {},
startUpgrade: function(t) {
void 0 === t && (t = !1);
if (t) {
this.callback = t;
this.OnLoadUpdate();
} else cc.error("请设置热更新回调方法");
},
OnLoadUpdate: function() {
if (cc.sys.isNative) {
cc.director.startAnimation();
this._storagePath = (jsb.fileUtils ? jsb.fileUtils.getWritablePath() : "/") + "hotupdate/";
console.log(this._storagePath);
jsb.fileUtils.isDirectoryExist(this._storagePath) || jsb.fileUtils.createDirectory(this._storagePath);
this.versionCompareHandle = function(t, e) {
console.log("JS Custom Version Compare: version A is " + parseInt(t) + ", version B is " + parseInt(e));
return parseInt(t) - parseInt(e);
};
this._am = new jsb.AssetsManager("", this._storagePath, this.versionCompareHandle);
this._am.setVerifyCallback(function(t, e) {
e.compressed, e.md5, e.path, e.size;
return !0;
});
cc.find("Canvas/hotupdatelayer/tips/label").getComponent(cc.Label).string = "正在检查更新,请稍候";
cc.sys.os === cc.sys.OS_ANDROID && this._am.setMaxConcurrentTask(2);
this.checkUpdate();
} else this.enterApp();
},
onDestroy: function() {
if (this._updateListener) {
cc.eventManager.removeListener(this._updateListener);
this._updateListener = null;
}
cc.sys.isNative && this._am && this._am.setEventCallback(null);
}
});
cc._RF.pop();
}, {} ],
login: [ function(t, e) {
"use strict";
cc._RF.push(e, "53f02HJmd5IWoTSTwvP9U6F", "login");
cc.Class({
extends: cc.Component,
properties: {
username: cc.EditBox,
idcard: cc.EditBox
},
start: function() {},
show: function(t) {
this.callback = t;
if (cc.sys.localStorage.getItem("实名认证")) this.callback && this.callback(); else {
cc.director.getScene().addChild(this.node);
this.node.x = cc.winSize.width / 2;
this.node.y = cc.winSize.height / 2;
}
},
gotoUrl: function() {
xfx.GNativeHelper.openWebView("https://api.minigame.xfxgame.com/xfx-privacy.html");
},
confirm: function() {
var t = this;
cc.loader.loadRes("prefab/xfxsdk/alert", function(e, s) {
if ("" != t.username.string) if ("" != t.idcard.string) if (t.validateCertificateNo(t.idcard.string)) if (t.getAge(t.idcard.string)) {
cc.sys.localStorage.setItem("实名认证", !0);
t.callback && t.callback();
t.node.destroy();
} else {
var a = cc.instantiate(s);
t.node.addChild(a);
a.getComponent("alert").show("请正确输入身份证号");
} else {
var n = cc.instantiate(s);
t.node.addChild(n);
n.getComponent("alert").show("请正确输入身份证号");
} else {
var i = cc.instantiate(s);
t.node.addChild(i);
i.getComponent("alert").show("请输入身份证号");
} else {
var c = cc.instantiate(s);
t.node.addChild(c);
c.getComponent("alert").show("请输入姓名");
}
});
},
getAge: function(t) {
var e = (t + "").length;
if (0 == e) return 0;
if (15 != e && 18 != e) return 0;
var s = "";
18 == e && (s = t.substr(6, 4) + "/" + t.substr(10, 2) + "/" + t.substr(12, 2));
15 == e && (s = "19" + t.substr(6, 2) + "/" + t.substr(8, 2) + "/" + t.substr(10, 2));
var a = new Date(s), n = new Date(), i = n.getFullYear() - a.getFullYear();
(n.getMonth() < a.getMonth() || n.getMonth() == a.getMonth() && n.getDate() < a.getDate()) && i--;
return i;
},
validateCertificateNo: function(t) {
if (!t) {
console.log("身份证号码不可以为空！");
return !1;
}
if (18 == t.length) {
var e = t.substring(0, 6), s = t.substring(6, 14), a = t.substring(14, 17), n = t.substring(17);
console.log("身份证号码:" + t + "、地区代码:" + e + "、出生日期:" + s + "、顺序码:" + a + "、校验码:" + n);
if (!{
11: "北京",
12: "天津",
13: "河北",
14: "山西",
15: "内蒙古",
21: "辽宁",
22: "吉林",
23: "黑龙江 ",
31: "上海",
32: "江苏",
33: "浙江",
34: "安徽",
35: "福建",
36: "江西",
37: "山东",
41: "河南",
42: "湖北 ",
43: "湖南",
44: "广东",
45: "广西",
46: "海南",
50: "重庆",
51: "四川",
52: "贵州",
53: "云南",
54: "西藏 ",
61: "陕西",
62: "甘肃",
63: "青海",
64: "宁夏",
65: "新疆",
71: "台湾",
81: "香港",
82: "澳门",
91: "国外"
}[parseInt(e.substr(0, 2))]) {
console.log("前两位地区代码无效，请重新输入！！！");
return !1;
}
var i = s.substring(0, 4), c = s.substring(4, 6), o = s.substring(6), r = new Date(i, parseFloat(c) - 1, parseFloat(o));
if (r.getFullYear() != parseFloat(i) || r.getMonth() != parseFloat(c) - 1 || r.getDate() != parseFloat(o)) {
console.log("出生日期无效，请重新输入！！！");
return !1;
}
var l = [ 7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2, 1 ], d = t.split(""), p = 0;
"x" == d[17].toLowerCase() && (d[17] = 10);
for (var h = 0; h < 17; h++) p += l[h] * d[h];
var g = p % 11;
if (d[17] == [ 1, 0, 10, 9, 8, 7, 6, 5, 4, 3, 2 ][g]) {
console.log("身份证号码有效，性别为：" + (a % 2 == 0 ? "女" : "男") + "！");
return !0;
}
console.log("校验码无效，请重新输入！！！");
return !1;
}
console.log("身份证号码位数不正确，请重新输入！！！");
return !1;
}
});
cc._RF.pop();
}, {} ],
native_bottom: [ function(t, e) {
"use strict";
cc._RF.push(e, "9fb29JW45hM2Ljr8yQgq1jg", "native_bottom");
cc.Class({
extends: cc.Component,
properties: {
imgNode: cc.Node,
bottomTxt: cc.Label,
closeBtnNode: cc.Node
},
onLoad: function() {
cc.log("nativeAd init.");
window.nativeBottomAd = this;
this.node.active = !1;
},
show: function(t, e) {
var s = this;
if ("oppo" == xfx.GSys.getPF() || "vivo" == xfx.GSys.getPF()) {
cc.log("title", t, "url", e);
cc.loader.load({
url: e,
type: "png"
}, function(t, e) {
var a = new cc.SpriteFrame(e);
s.imgNode.getComponent(cc.Sprite).spriteFrame = a;
});
this.bottomTxt.string = t;
this.node.active = !0;
}
},
close: function() {
this.onCloseClick();
},
onCloseClick: function() {
if ("vivo" == xfx.GSys.getPF()) {
this.node.active = !1;
xfx.GAd.closeNativeAd();
}
if ("oppo" == xfx.GSys.getPF()) {
if (0 == this.node.active) return;
this.node.active = !1;
xfx.GAd.closeNativeAd();
}
},
onAdClick: function() {
cc.log("native ad click");
xfx.GAd.clickNativeAd();
this.onCloseClick();
}
});
cc._RF.pop();
}, {} ],
native: [ function(t, e) {
"use strict";
cc._RF.push(e, "b6d5ccT+uNNnaFYgKy2HNnR", "native");
cc.Class({
extends: cc.Component,
properties: {
imgNode: cc.Node,
bottomTxt: cc.Label,
closeBtnNode: cc.Node
},
onLoad: function() {
cc.log("nativeAd init.");
window.nativeAd = this;
this.node.active = !1;
},
show: function(t, e) {
var s = this;
if ("oppo" == xfx.GSys.getPF() || "vivo" == xfx.GSys.getPF()) {
cc.log("title", t, "url", e);
cc.loader.load({
url: e,
type: "png"
}, function(t, e) {
var a = new cc.SpriteFrame(e);
s.imgNode.getComponent(cc.Sprite).spriteFrame = a;
});
this.bottomTxt.string = t;
this.node.active = !0;
}
},
onCloseClick: function() {
if ("vivo" == xfx.GSys.getPF()) {
this.node.active = !1;
xfx.GAd.closeNativeAd();
}
if ("oppo" == xfx.GSys.getPF()) {
if (0 == this.node.active) return;
this.node.active = !1;
xfx.GAd.closeNativeAd();
}
},
onAdClick: function() {
cc.log("native ad click");
if (this.node.active) {
xfx.GAd.clickNativeAd();
this.onCloseClick();
}
},
close: function() {
this.onCloseClick();
}
});
cc._RF.pop();
}, {} ]
}, {}, [ "hotupdatelayer", "alert", "login", "native", "native_bottom" ]);