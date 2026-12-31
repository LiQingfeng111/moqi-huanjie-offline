# 魔法祈幻界 · 离线单机版

基于 **REA 证据化逆向** 复刻的《魔法祈幻界》1.2.723 离线单机体验版。

> 策略：**不重写渲染**，完整复用原 APK 的 Cocos Creator 2.4.14 引擎、FairyGUI 包、美术资源与原版 JS 逻辑，仅将网络层 `xfx.GSocket` 替换为本地离线服务端，并内嵌原服单一数值真源与真实响应模板。
> 当前状态：190/190 个客户端发送动作全部按原服真源覆盖，角色对象（立绘/图标/名字/属性/资质/技能）已按原服真实结构还原，全新开局与全量自动化回归通过，已开启 **99999999 货币体验层**，可直接真实试玩。

---

## 1. 快速体验入口（本地网址直接玩）

**方式 A · 浏览器远程试玩（推荐，已开好服务）**

```bash
python game/tools/play_server.py
# 浏览器打开 http://127.0.0.1:8765
```

游戏实际运行在隔离测试机 `emulator-5556` 上，网页实时推送画面（MJPEG），**点击/拖动画面即操作游戏**，并内置一键安装、重启、重置存档、快捷流程按钮与 JS 异常监控。服务只绑定 `127.0.0.1`，命令走白名单。服务带自守护：测试机离线时自动以独立进程拉起 `avd30test -port 5556`（可用 `PLAYTEST_AUTOSTART_EMULATOR=0` 关闭），宿主回收后台 shell 任务也不会中断试玩。对照机 `emulator-5554` 不受影响。

**方式 B · 从 GitHub Release 下载安装**

- 下载地址：[`v1.2.723-offline-r7`（Latest）Release 里的 `mfkwg-offline.apk`](https://github.com/LiQingfeng111/moqi-huanjie-offline/releases/download/v1.2.723-offline-r7/mfkwg-offline.apk)（359,211,713 B，约 343 MB，SHA-256 `87de8182...655`）。私有仓库需登录 `LiQingfeng111` 账号下载。旧版 `v1.2.723-offline` / `r2` / `r3` / `r4` / `r5` / `r6` 保留作历史记录。
- **r7 重点修复**：账号/英雄经验条满即按真源升级并同步体力上限与角色等级上限；月卡 30 天生效期内禁止重复购买、每日奖励按 `data_字典` 真源发放；英雄实例全局唯一序号 + 队列跨队去重/派遣即清理，四星五星与重复角色共存不互吞；招募概率按「本轮保底第 N 次」取 `data_抽卡` 概率档、39 次保底与活动 UP 50%、十连必出 2 星以上、日/周/月计数按自然周期轮换。实机验证等级 1→2（经验 2/10、体力上限 20→21）、月卡重复购买被拒、十连后伙伴 3→13 人不同星级共存。
- 本地副本：`.local/build/mfkwg-offline.apk`（L1/L2 大文件不进 Git，清单见 [`artifacts-manifest.md`](artifacts-manifest.md)）。

**首次进入流程**：

1. **只在测试机安装**，不要覆盖装有原版的对照机（详见第 6 节）；签名是本地调试密钥，与官方版不同。
2. 启动 → 等待加载 → 点击「继续」→ 进入登录页。若出现粉色提示箭头，先点左下角橙色协议勾选框（试玩台「切换协议勾选」按钮）再点「继续」。
3. beta 账号密码登录：`123456` / `123456`（任意账号密码均可，离线不校验）。
4. 命名角色（如 `yuanzh`）→ 序章剧情 → 右上角「跳过」并确认，即可进入主场景「舍间」。
5. 版本串显示 `1.2.723.beta.beta` 即代表单机补丁已生效；金币/虹石显示 `9999万` 即体验层生效。

**主界面坐标（640×960 / density 320）**：任务 `(540,80)`、活动宣传板 `(105,150)`、悬赏 `(440,175)`、充值 `(540,160)`、邮件 `(540,250)`、首充 `(105,260)`、签到 `(540,335)`、助手 `(540,640)`、回想 `(540,720)`；底部 tab：舍间 `(105,920)`、校园 `(205,920)`、伙伴 `(320,920)`、冒险 `(430,920)`、龙车 `(540,920)`。

完整玩法→协议索引、存档重置命令与反馈格式见 [`docs/PLAYTEST-GUIDE.md`](docs/PLAYTEST-GUIDE.md)。

---

## 2. 体验货币层（99999999）

补丁层 `topUpCurrencies()` 在每次请求前后把 `data_物品_货币商品` 中 **6 种货币** 锁定为 `99999999`：

| 货币 | ID | 值 |
| --- | --- | --- |
| 金币 | 3 | 99999999 |
| 虹石 | 4 | 99999999 |
| 竞技币 | 1 | 99999999 |
| 公会个人奖章 | 2 | 99999999 |
| 能量 | 5 | 99999999 |
| 魂力 | 6 | 99999999 |

商城购买、抽卡、扩建等扣费后显示值仍为 99999999，便于连续实测。体力保持 `20/20`。

> **原服单一数值真源 `game/data/initial-state.json` 未改动**（仍为金币 3000）；99999999 只存在于离线补丁层，随时可关闭。

### 点击即完成付费（单机有意差异）

充值、礼包、月卡、累计充值奖励全部改为**点一下立即成功、立即到账**，不调 SDK、不弹支付页：

- `PayShop.Charge`：按 `data_商城_充值` 发放对应虹石，首次触发首充双倍并置 `资料.首充标记=是`，按 `充值金额/100` 累加 `充值累计积分`。
- `PayShop.payGift`：按 `data_商城_礼包` / `data_up角色_礼包` 发放礼包内容，累加积分，不限购、不扣虹石，可反复点击。
- `PayShop.PayMouthCard`：直接 +30 天 `月卡剩余天数`、立即给 300 虹石、累加 `gdata.统计.购买月卡`（解锁幼儿园 VIP 床位等权益）与 30 积分；`Activity.RewardMouthCard` / `Player.rewardMonthCard` 按日领取 100 虹石并递减天数。
- `PayShop.checkPay`：客户端点击后轮询此动作弹出「获得物品」，服务端立即返回本次订单奖励；`getCharge` / `getChargeGift` / `listReward` 实时刷新首充标记、可购状态与累计充值档位，`getReward` 按积分领取。
- 订单 `orderInfo.state = "已发货"`（原服点击后为"待发货"，需真实支付回调）。

---

## 3. 全功能对照与有意差异

已用 **原服影子玩家（独立随机账号，201 步真实开局 + 190 个 `wsSend` 全量动作，响应按 `server`/`action` 严格匹配）** 逐字段对照离线单机版，并修复所有可修复的行为差异。完整矩阵、量化结果与复现命令见 [`docs/DIFF-MATRIX.md`](docs/DIFF-MATRIX.md)。

已实现本地闭环并按原服条件码对齐的主要玩法：公会创建与管理、**竞技场全链路（排行、对手、进攻阵容设置、挑战与胜负结算、积分/竞技币、挑战记录、商店兑换、虹石/挑战券补充次数）**、**新手基础阵容（露丝/莉莉/卡莉欧并预编 1/5/6 队）**、**金币/虹石抽卡 → 宝宝背包 + 同步登记英雄仓库（幼儿园仍可孵化）**、**¥19.8 招募令固定直接获得当期 UP 茜蒂恩（10 号）**、放置挂机与温泉招待、野外巡逻、装备强化与英雄进阶、晶石迷宫状态/魂灵行商/公会支援、商城限购与刷新、任务/签到/邮件/好友、充值/月卡点击即完成付费。

新号开局即送 3 名基础英雄（1 号露丝、3 号莉莉、2 号卡莉欧，按 `data_字典`「新手金币抽卡英雄ID」=1 领衔）并编好队伍，打开「魔女仓库」即可看到角色，直接编队/出战，不必先走完新手引导抽卡与孵化。竞技场从新号可直接体验：测试层开启原版白名单开关 `资料.白名单=1`（免去通关 3-4 的前置）、每日次数 8 次并补 8 张「竞技场挑战券」、8 张「单抽券」、8 个「孵化加速道具」；`资料.普通关卡ID` 最低提到 7（只升不降），商店街/珍宝阁无需先通关 1-5 即可直接购买。

### 自动保存机制

`mfkwg_offline_save_v1` 写在 Cocos `cc.sys.localStorage` 对应的本地 SQLite 中，按「每一次操作即落盘」设计：

1. **每次协议请求返回都落盘**（含条件码）；客户端 `wsMessage` 监听同步覆盖 `window.gdata` 后**立刻 `flushSave()` 回写并落盘**，再延迟 30ms 兜底捕获 UI 回调中的本地变更；
2. 每 **250ms** `flushSave()` 高频对齐客户端 `window.gdata` 与服务端状态并落盘；
3. 关键事件 `结束战斗` / `下一章节新手` / `MSG_EVENT.MSG_引导结束` 触发后即落盘，`cc.game.EVENT_HIDE` / `EVENT_SHOW`（切后台/回前台）、`beforeunload` / `pagehide` 再兜底保存；
4. 启动 `loadState()` 读取存档并归一化英雄/引导/宝宝对象；r4 旧存档中被一次性预填的 72 个引导章节会自动清空（保留英雄/关卡/背包进度），让剧情按原版逐章恢复。

抽卡奖励按原服以 `类型: "宝宝"` 写入 `gdata.背包` 并同步 `召唤角色` / `获得<宝宝名>` / `抽卡没三星` / `招募令获得<活动日期>` 等计数，同时**立即把抽中角色登记进 `gdata.英雄` 与 `gdata.已拥有英雄`**，抽完即可在「魔女仓库」看到；背包中的宝宝仍可在幼儿园委托孵化，孵化奖励返回英雄实例 id 供 `UIIcon` 正确显示头像。

¥19.8 招募令对应客户端 `Game.getUpHero`，按原版提示「招募令每期限1次，直接获得活动角色」固定发放当期 UP 角色 10 号茜蒂恩（`data_字典`「抽卡概率up保底」=10 与 `data_抽卡`「概率up角色」交叉校验），点击即完成付费，不重复扣单抽券；`招募令获得20250924` 计数 +1，客户端按钮切为「已获得」。当抽卡视频未触发完成事件时，补丁 3.5 秒兜底直接弹出「获得物品」头像，避免点了不出头像。

### 单机模式有意差异（非缺陷）

- TapTap 登录与 TapSDK 签名校验 → 改用 beta 本地账号系统；版本串显示 `1.2.723.beta.beta`
- 6 种货币锁定 `99999999`（体验层），因此原服「金币/虹石不足」类提示不会触发
- 热更新 → 直接使用包内资源；广告、真实支付、云存档、Bugly 上报屏蔽
- 联网排行榜与实时双人聊天 → 使用原服真源静态对手/排行数据与本地响应；付费点击即完成发货
- 公会创建：原服新号缺材料报「不足」，单机可直接创建本地公会，未建会时其余 `Guild.*` 动作仍严格返回原服条件码
- 体验层新手便利（与原服开局差异）：原服新号 `gdata.英雄` 为空、需走完引导抽卡并幼儿园孵化才有角色；单机预置 3 名基础英雄并编队，且抽中即同步入英雄仓库（不改变原服「宝宝」奖励协议与幼儿园孵化流程）；另补 8 个孵化加速道具、将 `资料.普通关卡ID` 最低提到 7 以直接开放商店街/珍宝阁（仅状态层放宽，业务代码零改动）
- ¥19.8 招募令：原服为限次付费直购当期 UP；单机点击即完成付费并固定获得 10 号茜蒂恩，不扣单抽券

### 已知限制

- `classes2.dex` 中屏蔽 TapSDK 的补丁基于绝对偏移 `0x0C4478`，换版本会失效。
- 15 号角色「莱塔」在 FairyGUI `魔女资源` 包与 `spine/人设` 中本来就没有图像（原版 APK 1.2.723 自身漏打包，仅带两条莱塔视频）；离线版已从原版视频帧裁制补充 `game/patch/laita-icon.png`（160×200 头像）与 `game/patch/laita-portrait.png`（600×900 立绘），随包写入 `assets/assets/resources/` 并注入 FairyGUI 11 个图标槽、人设/Q版/宝宝 spine 与 `nameChange`/`QNameChange`/`actionNameChange`/`newHero`/`Hero15` 战斗类，伙伴页头像与角色详情立绘均已实机显示。原版技能与数值完整。
- 若发现某入口提示与原版不一致，请按 `docs/PLAYTEST-GUIDE.md` 第 7 节反馈。

---

## 4. 仓库结构（project-rules v2 分层）

| 路径 | 层级 | 说明 |
| --- | --- | --- |
| `game/patch/offline-server.js` | L0 | 离线服务端核心补丁、状态机、自动存档、货币体验层、竞技场闭环、招募令头像兜底、商店列表、莱塔图标/立绘注入 |
| `game/patch/laita-icon.png` | L0 | 从原版莱塔视频帧裁制的 160×200 补充头像，随包写入 `assets/assets/resources/laita_icon.png` |
| `game/patch/laita-portrait.png` | L0 | 从原版莱塔视频帧裁制的 600×900 补充立绘，随包写入 `assets/assets/resources/laita_portrait.png` |
| `game/tools/gacha_save_test.js`, `pvp_flow_test.js` | L0 | 抽卡/幼儿园/存档与竞技场闭环 Node 回归（CI 必跑） |
| `game/tools/build_offline.py` | L0 | 解密/注入/XXTEA 回写/DEX patch/重建 APK |
| `game/tools/decompile_all.py` | L0 | 一键解密原版全部 `.jsc` 并生成资源索引 |
| `game/tools/extract_actions.py`, `probe_server.py`, `gen_action_*.py` | L0 | 动作提取、原服探测、规则与模板生成 |
| `game/tools/shadow_probe.py`, `shadow_diff.js`, `diff_actions.js`, `harness.js` | L0 | 原服影子玩家真源采集、双端逐字段差异矩阵、190 动作回归 |
| `game/tools/play_server.py` | L0 | 本地浏览器试玩台（实时投屏 + 触控/按键转发 + 一键安装/重启/重置存档） |
| `site/index.html` | L0 | 在线试玩说明页（GitHub Pages 源目录，私有仓库 Free 套餐需升级或改公开后启用） |
| `.github/workflows/verify.yml` | L0 | GitHub Actions：语法检查、190/190 回归、真源与文档完整性校验 |
| `game/decompiled/` | L0 | **全部 9 个解密后的可读 JS 源码**（4.8 MB，含主逻辑 `assets/assets/main/index.js`、Cocos 引擎、FairyGUI、xfxsdk） |
| `game/data/asset-index.json` | L0 | 1834 个资源条目 + 1114 个 Cocos 逻辑路径（类型/UUID/import 映射）+ 14 个角色 spine 人设目录 |
| `game/data/sysdata.json` | L0 | 原服 `Index.index` 的 68 张配置表（单一数值真源） |
| `game/data/initial-state.json` | L0 | 原服初始 `gdata`（金币 3000） |
| `game/data/action-catalog.json`, `action-schemas.json`, `action-rules.json`, `action-samples.json` | L0 | 190 动作目录、189 条原服探测结构与响应模板 |
| `docs/PLAYTEST-GUIDE.md` | L0 | 试玩入口、坐标、玩法索引、未解锁清单 |
| `docs/REVERSE-LEDGER.md` | L0 | REA 证据链、XXTEA 格式、协议、验收与已知缺口 |
| `docs/DIFF-MATRIX.md` | L0 | 原版 vs 离线单机全功能差异矩阵、修复记录与对照复现命令 |
| `artifacts-manifest.md` | L0 | L2 大文件清单与 SHA-256、重建命令 |
| `.local/` | L1/L2 | 解密产物、探测原始响应、基线截图、构建 APK；**不进 Git** |
| `*.apk` | L2 | 原版与离线版 APK；**不进 Git**，仅本地保留 |

---

## 5. 本地运行、更新与扩展

```bash
# 1) 从原版 APK 解密全部 JS 源码并刷新资源索引（仓库已附带结果，需要同步新版时才跑）
python game/tools/decompile_all.py

# 2) 重建离线包（默认从原版 APK 解密；--use-decompiled 使用你改过的 game/decompiled 源码）
python game/tools/build_offline.py [--use-decompiled]
# 输出 .local/build/mfkwg-offline-unsigned.apk
# 再执行 zipalign -f -p 4 与 apksigner sign（详见 docs/REVERSE-LEDGER.md 第 5 节）
```

想改什么，就改对应的一层，然后重建：

| 想做的事 | 修改位置 |
| --- | --- |
| 改货币、成长、掉落、技能数值 | `game/data/sysdata.json`（68 张表单一真源）/ `game/data/initial-state.json` |
| 改协议响应、状态机、存档、99999999 货币层 | `game/patch/offline-server.js` |
| 改客户端 UI 逻辑、新增玩法入口 | `game/decompiled/assets/assets/main/index.js`，构建时加 `--use-decompiled` |
| 替换/追加角色立绘、图标、音频 | 参照 `game/data/asset-index.json` 的 `spine_character_dirs` 与逻辑路径/UUID 映射；新增一个角色须同时覆盖 11 个 FairyGUI 图标槽、3 组 spine（人设/Q版/宝宝）、`nameChange`/`QNameChange`/`actionNameChange`/`newHero` 映射及 `Hero<id>` 战斗类，莱塔的完整注入实现见 `game/patch/offline-server.js` 的 `installLaita*` |
| 微调某个 action 的原服响应模板 | `game/data/action-samples.json` |

关键实现要点：

- Cocos `.jsc` 为 XXTEA + gzip，密钥 `4ca968f1-ff7e-48`；回写必须追加 **4 字节对齐补零 + 原始 gzip 长度小端 u32**，否则报 `Can't decrypt code for assets/main/index.jsc`。
- 协议请求 `{"server","action","data","sign"}`，签名 `md5(o + server + action + "y$xQ%!8Mj(PIC1&1z_")`；响应 `Base64(zlib.deflate(JSON))`，中文需 `\uXXXX` 转义并直接对 deflate 字节做 Base64。
- Node 沙箱全量回归：`game/tools/harness.js` 对 190/190 个发送动作逐一调用 `handle()`，**190 成功 / 0 异常**；`gacha_save_test.js`（37 项）、`pvp_flow_test.js`、`gate_story_save_test.js`（21 项）、`meeting_maze_test.js`（42 项）、`progression_gacha_fix_test.js`（30 项经验/月卡/队列/星级/招募概率专项）全部纳入 CI。
- 与原服逐功能对照：`python game/tools/shadow_probe.py` → `python game/tools/gen_action_samples.py` → `node game/tools/shadow_diff.js` → `node game/tools/diff_actions.js`（输出 L1 报告到 `.local/verify/`，方法见 `docs/DIFF-MATRIX.md`）。

---

## 6. 模拟器隔离规范（重要）

- 对照机 `emulator-5554`：**原版签名 `7a444065`**，仅用于与官方行为对照，**严禁**安装或覆盖离线包。
- 测试机 `emulator-5556` / AVD `avd30test`：独立签名，所有调试、试玩、存档重置只在此进行。
- 离线存档键：`mfkwg_offline_save_v1`（Cocos `cc.sys.localStorage` → `/data/data/com.keiwangai.mfkwg/databases/jsb.sqlite` 的 `data` 表）；重置命令见 `docs/PLAYTEST-GUIDE.md` 第 6 节。

---

## 7. 声明

本项目仅供个人学习、研究与离线兼容性验证，不提供原版安装包，不含任何绕过付费或对外运营能力；原游戏美术、文本与配置版权归原权利人所有。
