# 魔法祈幻界 1.2.723 逆向与单机化台账

## 1. 目标与边界

- 原始样本：`魔法祈幻界-1.2.723-com.keiwangai.mfkwg.apk`（358,263,951 B，SHA-256 `29f6360386b4b019bf6dc74334c66c535916e379d385a699432940ce7cafc1bb`）。
- 包名 `com.keiwangai.mfkwg`，versionCode `1020723`，minSdk 21 / targetSdk 31。
- 引擎：Cocos Creator `v2.4.14`（JSB）+ FairyGUI；原生库 `lib/arm64-v8a/libcocos2djs.so`（29,346,208 B）与 `lib/armeabi-v7a/libcocos2djs.so`（22,959,600 B）。
- 单机化策略：**不重写渲染**，复用原 APK 的引擎、资源、FairyGUI 包与原版 JS 逻辑，仅把 `xfx.GSocket` 替换为本地离线服务端，并将数值真源与初始状态内嵌。

## 2. REA 证据链

| 步骤 | 证据 ID |
| --- | --- |
| APK 静态摘要 | `ev_929d99b9f85b77945409041b16489187d89898f889a423073c9ce583e63c4fce`（父 `ev_784a18c67b6b3b07e36276dcb4a39905195916633e6be6cbb7dc64a278b5e945`） |
| 安装原版 | `ev_2b4d36ee55241705d86dbfbc1661b095dab03d432e1bdbfe2d8efff13669db75` |
| 启动原版 | `ev_32efd51e21b3c555a25b18a58170e05d666401448fc2efbea169e0b5fff21aa3` |
| 首帧截图 | `ev_1220fbce985aed7214aaffb45c28eb1ae472b9b67b711ef5e2dae01f931c77b3` |

原版基线截图（L1，不进 Git）：`.local/baseline/shot01`–`shot08`，覆盖隐私弹窗、加载页、Logo、协议勾选、TapTap 手机号登录页。

## 3. Cocos JS 解密与回写格式

- 全部 9 个 `.jsc` 使用 XXTEA + gzip 加密；密钥在 `libcocos2djs.so` 中由 `jsb_set_xxtea_key` 设置：
  - 符号 `0xba8260`，PLT `0x1acfa50`，调用者 `0xb1120c`，密钥字符串 VA `0x835de5` = `4ca968f1-ff7e-48`（16 字节）。
  - `xxtea_decrypt` 实现 `0xbdab4c`，核心 `0xbdac10`，Delta `0x9E3779B9`，轮数 `6 + 52/n`。
- **回写关键（踩坑记录）**：Cocos `xxtea_encrypt` 不是简单 `XXTEA(gzip(js))`。它先把明文按 4 字节补零，再把原始明文长度以小端 u32 写入**最后 4 字节**，然后 XXTEA 加密；解密端会校验 `last_word ∈ [4n-7, 4n-4]`。少了这个长度尾会报 `jsb_global.cpp, 187: Can't decrypt code for assets/main/index.jsc`。
- 解密产物（L1）：`.local/decompile/js/`；核心逻辑 `assets/assets/main/index.js`（2,224,958 B），SDK `assets/src/assets/xfxsdk/xfxsdk.js`。

## 4. 协议与单一数值真源

- 请求：`{"server":..., "action":..., "data":..., "sign": md5(json+server+action+"y$xQ%!8Mj(PIC1&1z_")}`。
- 响应：`Base64(zlib.deflate(JSON))`，JSON 内中文以 `\uXXXX` 转义；客户端 `xfx.GToolset.socketDecode` 用 `Uint16Array` 逐字节转码再 `decodeUnicode`。
- 客户端共 190 处 `wsSend`、171 个唯一 action、22 个 server；`bindMessage` 共 236 处、184 个唯一 `(server, action)` 监听对。
- 原服 `111.230.14.39:10001` 可连通；`Index.index` → 68 张 `data_*` 表，导出 `game/data/sysdata.json`（单一数值真源）；`Player.loginChannel` + `Player.entergame` → `game/data/initial-state.json`。

## 5. 离线补丁

- `game/patch/offline-server.js`：提供 `OfflineSocket`、本地存档 `mfkwg_offline_save_v1`（`cc.sys.localStorage`）、协议兼容的 `encodeResponse`（自定义 `base64Bytes` 直接编码 `pako.deflate` 字节 + `\uXXXX` 转义）、热更新屏蔽、广告/支付 stub、beta 通道强制、`跳过引导` 黑屏遮罩收尾与引导状态诊断。
  - 已实现的核心 action：`Index.index`、`Player.login/loginChannel/reg/entergame/reEntergame/rename/setNewPlayerStatus/setNewPlayerStep/finishGuide/setIcon/setIconFrame/setPanelRole/refreshPhysical`、`Game.coinDraw/diamondDraw/addCount/storyReward/getPlayerInfo/getRedPoint`、`Gate.win/battleResult/fightResult`、`Activity.Sign`、`Building.startUpgrade/upgrade`、`Task.getRewardTaskList`、`Hero.updateFeeling/setReliabilityTrue`、`Mail.list`、`Friend.getApplyList`；全量动作见下方真源表（不再使用通用兜底）。
- **全量动作真源（190/190 覆盖）**：
  - `game/tools/extract_actions.py` → `game/data/action-catalog.json`：按 `cc._RF.push` 模块边界解析 `e.SERVER`，静态提取 190 处 `wsSend`（含参数键）、236 处 `bindMessage`、196 个唯一 `(server, action)`、23 个 server。
  - `game/tools/probe_server.py` → `game/data/action-schemas.json`：用独立随机测试账号向原服 `ws://111.230.14.39:10001` 做两轮全量探测（首轮通用参数、次轮 warmup + 从 `sysdata` / `gdata` 动态构造真实 ID），记录 189 个 action 的真实 `code` / `msg` / 响应字段结构（109 条 code0）。原始响应保存在 `.local/probe/*.json`（L1）。
  - `game/tools/gen_action_rules.py` → `game/data/action-rules.json`；`game/tools/gen_action_samples.py` → `game/data/action-samples.json`（189 条脱敏响应模板，98 条 code0，118 KB）。
  - `offline-server.js` 内置 `H` 表共 141 个本地状态机处理器，覆盖 23 个 server；其余 action 按原服真实 `code` / `msg` / 业务字段模板响应；`applyExtra` 用真源补齐所有额外响应字段。合计覆盖 190/190 个发送动作。
- `game/tools/build_offline.py`：解密原 `index.jsc` → 前置注入 `OFFLINE_SYSDATA` / `OFFLINE_INITIAL_STATE` / `OFFLINE_ACTION_SAMPLES` / `OFFLINE_ACTION_CATALOG` 与补丁 → gzip → 按 Cocos 长度尾格式 XXTEA 重加密 → patch `classes2.dex` 中 `org.xfx.plugin.taptap.Channel.init()`（整段 130 code units 置 nop + `return-void`，并重算 SHA-1 与 adler32）→ 重建 APK。
- 构建后处理：`zipalign -f -p 4` → `apksigner sign --ks ~/.android/debug.keystore`。

## 6. 当前状态与已知缺口（持续更新）

- 已验证（测试机 `emulator-5556` / AVD `avd30test`，签名 `5e9602b7...`）：
  1. 原生 XXTEA 解密通过，`[offline-server] installed, sysdata tables=68, getPF=beta, getChannel=beta`。
  2. TapSDK 签名校验 Toast 已消除（仅剩非致命 `TapPayment has not been initialized`）。
  3. beta 登录页 `offline`/`123456` 登录成功，角色命名 `yuanzh` 成功，进入新手剧情。
  4. 新手剧情 `序章第三部分` → `序章第四部分`（战斗教学）→ `第一章第一部分` 可正常推进；剧情选项、好感度回调（`Game.addCount` / `Hero.updateFeeling`）正常。
  5. 主场景（舍间）完整渲染：顶部等级/经验/能量/金币/虹石、任务/活动/悬赏/充值/邮件/签到/助手/回想、底部 舍间/校园/伙伴/冒险/龙车；仓库等二级界面可打开，无 JS 异常。
  6. **全量版（190/190 action 真源覆盖）全新安装回归通过**：卸载重装 → 隐私提示同意 → 加载 → `123456`/`123456` 登录 → 命名 `yuanzh` → 序章第一部分 → 点击「跳过」确认后 `[offline-server] skip guide cleanly` → 直接回到主场景（金币 3,000 初始真源），无黑屏、无 TypeError/ReferenceError。
  7. 全量版主场景逐项巡检：宣传板（公告/活动/预告）、邮件箱、活动、悬赏、充值、签到、任务、助手、回想、舍间/校园/伙伴/冒险/龙车，触发 `Task.getMainLineList` 等原服真源动作，全程无 JS 异常；签到按 `data_账号_签到` 发放首日奖励（消耗品 1 × 20）。
  8. **全量 action 自动化回归（Node 沙箱 `.local/verify/harness.js`）**：对 190/190 个发送动作按原服探测参数逐一调用 `handle()`，190 成功 / 0 异常；统一补齐 `gdata`、`task_list`、`branch_list`、`activity_list`、`friend_list`、`red_point`、`mail_list`、`friend_apply_list`、`new_chat_list`、`new_guild_chat` 与错误 `msg`。修复前 `payCost` 中 `it = bagItem(id)` 漏写 `var` 导致 9 个购买/强化/扩容动作抛 `ReferenceError`，现已修复并重签回归。
  9. 原版对照机 `emulator-5554`（原版签名 `7a444065`）与离线版 `emulator-5556` 同分辨率逐屏对照：登录页 UI 一致（仅版本串 `1.2.723.beta.beta` 与登录入口按单机切换），主场景沿用原版全部美术与 FairyGUI 包。
- 已修复的关键问题：
  - `GSys.getPF()` / `getChannel()` 覆盖时机（在 `xfx.init` 包装中再确认一次）。
  - `socketDecode` 二进制 Base64 编码错误（改为 `base64Bytes`）。
  - 主界面默认响应缺 `new_chat_list` / `new_guild_chat` 导致 `index.jsc:75665` TypeError。
  - `setNewPlayerStatus` 未更新 `gdata.资料.新手状态` 导致命名弹窗死循环。
  - `Game.storyReward` 返回空奖励数组会导致引导停在奖励节点，现返回非空奖励。
  - `跳过引导` 在战斗教学节点残留黑屏遮罩，现由 `cc.director.emit` 包装干净收尾。
  - `payCost` 漏写 `var it` 导致 `Bag.expand` / `Equip.Intensify` / `Shop.buy` 等 9 个动作抛 `ReferenceError`；并统一补全早返回 handler 的公共响应字段与错误 `msg`。
- 体验与测试入口：见 `docs/PLAYTEST-GUIDE.md`（含主界面坐标、玩法→协议动作索引、未解锁/未闭环清单、存档重置与反馈格式）。
- 单机体验货币层：`topUpCurrencies()` 在补丁层把 `data_物品_货币商品` 中 6 种货币全部锁定为 `99999999`（每次请求前后补满），便于连续实测商城/抽卡/扩建；原服真源 `initial-state.json` 保持原样（金币 3000）。
- 已知缺口：
  1. 190 个发送动作已 100% 按原服真源覆盖（141 个本地状态机 + 189 条原服响应模板），但公会/晶石迷宫/竞技场/放置等重度玩法在「测试账号未解锁」条件下原服本身返回业务错误码；单机版忠实还原这些提示，玩家需按原版流程逐步解锁，尚未逐屏实测全部深度玩法闭环（明细见 `docs/PLAYTEST-GUIDE.md` 第 5 节）。
  2. `classes2.dex` 补丁基于绝对偏移 `0x0C4478`，属于脆弱补丁；后续应改为 smali/反编译级修改或独立包名构建。
  3. 完整新手引导含交互点击步骤（扩建床位、育成加速等），单机版沿用原版 UI 流程；测试主场景时使用了 `新手状态=7` 的存档 shortcut，完整从零开局仍需逐一验证所有交互节点。
  4. 对照模拟器 `emulator-5554` 必须保持原版签名 `7a444065`，**禁止**把修改版 APK 覆盖安装到对照机；所有测试只在 `emulator-5556` / `avd30test` 上进行。

## 7. 完整源码归档与角色资源修复

- **完整源码入仓**：新增 `game/tools/decompile_all.py`，一键从原版 APK 解密全部 9 个 `.jsc` 到 `game/decompiled/`（4.8 MB，含 `assets/assets/main/index.js` 2,224,958 B 主逻辑、Cocos 引擎、`fairygui.js`、`xfxsdk.js`），并展开 `assets/assets/resources/config.json` 生成 `game/data/asset-index.json`（1834 个 APK 条目、1114 个逻辑路径→类型→UUID→import 文件映射、14 个角色 spine 人设目录）。
- **`build_offline.py` 新增 `--use-decompiled`**：可读取用户改过的 `game/decompiled/assets/assets/main/index.js` 重新打包，实现客户端源码级本地更新与扩展。
- **角色资源失效根因**：离线补丁旧版 `gacha()` / `ensureHero()` 造出的英雄对象只有 `{id, 等级, 星级, 经验, 技能等级, 装备}`，缺少原服 `gdata.英雄` 的 `英雄id`、`名称`、`定位`、`生命/攻击/防御/敏捷成长`、`总评价`、`信赖度级别`、`主动/被动技能等级`、`装备.部位一~六` 等字段。客户端 `CHero.getHeroBasedata(t.英雄id)` 因此对 `parseInt(undefined)` 返回 undefined，`UISuccubaDetail.onBind` 在 `this.basedata.主动技能` 抛 `TypeError`，整页初始化中断，伙伴列表卡片空棕、详情页名字/属性/技能全部保留 FairyGUI 占位符（`角色名称`、`????`、`技能的名字`）。
- **修复**：`offline-server.js` 新增 `makeHero()` / `normalizeHero()` / `normalizeHeroes()`，按原服探测样本（`.local/probe/*.json` 中 `魔女数据` 与 `gdata.英雄`）补齐全部字段；旧存档在 `loadState()` 与 `handle()` 时自动迁移；星级不低于 `data_角色.星级` 原生星级（否则 `CHero.getUpStarData` 返回 undefined）；抽卡池排除 `1001 卫兵` 等无主动/被动技能的纯战斗单位。
- **实机验收**（`emulator-5556`，包 SHA-256 `ca88860da1f7796337c5308f72547ac1eca8c87746293e491090bb31aa568c95`）：
  - 伙伴列表 15 个角色中 14 个头像正常显示，星级与定位正确；
  - 角色详情（如「凯特」）显示名字、完整 spine 立绘与 Q 版、等级 1/60、生命 165/攻击 54/防御 39/敏捷 4、资质系数 28.8/23.7/21.3/20.4、战力 155、技能「回天剑舞」「破甲之刃」及描述；全程无 JS 异常；
  - 190/190 动作全量回归通过（0 异常）。
- **莱塔缺图根因与补齐**：`game/data/asset-index.json` 检索「莱塔」仅命中两条视频（`video/15莱塔毒箭蛙视频`、`video/15莱塔毒箭蛙视频反转`）；FairyGUI `ui/魔女资源` 包（`assets/assets/resources/native/eb/ebf785ac-ff73-4b7c-b9e2-c96ed53ac9e1.bin`，20,978 B）内枚举中文字符串仅有 1~14 号角色图标，无 `15莱塔箭毒蛙魔女图标`；而 `data_角色` id=15 配置完整。因此这是**原版 APK 1.2.723 自身素材漏做/漏打包**，不是复刻遗漏。离线版从原版自带视频 `assets/assets/resources/native/c1/c12d5103-e78b-4fb2-9676-408bc7ea6296.mp4` 抽帧、裁剪 `(200,220,820,1020)` 并缩放为 160×200，加柔和边缘渐隐生成 `game/patch/laita-icon.png`；`build_offline.py` 将其写入 `assets/assets/resources/laita_icon.png`；`offline-server.js` 的 `installLaitaIcon()` hook `fgui.UIPackage.getItemURL`，拦截 `15莱塔箭毒蛙*` 并注入 `fgui.PackageItem`（SpriteFrame 160×200）。Cocos 2.4 JSB 下 `cc.textureCache.addImage`、`Image` data URL、`cc.url.raw`、`cc.loader.load(path, cc.Texture2D, cb)` 均不可用，最终采用 `cc.loader.load(path, callback)` 不带类型参数并在 hook 安装时预加载，实机日志 `[offline-laita] sprite frame ready via assets/resources/laita_icon.png`，伙伴页头像正常显示。

## 8. 原版 vs 离线全功能对照与整改（2026-12-29）

- **对照方法**：在原版对照机 `emulator-5554`（签名 `7a444065`）启动原版 APK 采集登录页基线；由于 TapTap 登录需真实手机号验证码，协议与玩法行为以官方测试服 `ws://111.230.14.39:10001` 的**原服影子玩家**为真源。`game/tools/shadow_probe.py` 以独立随机账号执行「真实开局预热 + 190 个 `wsSend`」共 201 步，按 `server`/`action` 严格匹配响应并跳过服务端主动推送，彻底消除早期探测的顺序错位问题。
- **真源升级**：`game/tools/gen_action_samples.py` 合并严格匹配影子探测与原始探测，按 `code0 > 业务字段数 > 严格匹配` 评分并合并所有 code0 响应的业务字段，生成 `game/data/action-samples.json`（190 动作 / 128 code0 / 56 含业务字段，219,602 B）。
- **整改范围**：`game/patch/offline-server.js` 统一对所有响应调用 `applyExtra` 补齐原服字段；移除无根据的 `list/info/data` 兜底；按真源重写 14 类业务状态机与条件码（签到、装备强化石、背包扩容、幼儿园加速、邮件、公会、竞技场、挂机/巡逻、温泉、迷宫、商城刷新、月卡/实名、英雄条件校验）；修复错误码串台与模板 msg 覆盖状态机 msg 的问题。
- **量化结果**：影子对照 201 步完全一致 54 → **107**，离线误报 8 → **0**，真源 code0 模板 98 → **128**；190/190 自动化回归 0 异常。剩余差异均为第 4 节有意差异、良性额外字段、原服主动推送或随机抽卡参数差异，逐项登记在 `docs/DIFF-MATRIX.md`。
- **工具入仓**：`game/tools/shadow_probe.py`、`shadow_diff.js`、`diff_actions.js`、`harness.js` 全部纳入 L0，可随时复现双端对照。

## 9. 竞技场与队伍链路审计与修复

- **客户端真实调用链**（`game/decompiled/assets/assets/main/index.js`）：
  `UIPvpMain` → `Pvp.getRank` → `Pvp.getOpponent` → 点击挑战 → `Team.getTeam(opponent_id, team_no)` 取对手防守阵容 → `UIFormSetting` 保存防守/进攻队伍 → `Team.setup_save` 且 `data === "pvp"` → `CPvp.challenge` → 战斗结束 `CPvp.fightResult("win"/"lose", ...)` → `UIFightWin.beginPvpAni` 读 `新积分 - 原积分` 与 `奖励[0].数量`；`UIPvpRecord` 读 `t.list`。
- **关键事实**：`CTeam.getTeamData(e)`（`index.js:8341`）直接读 `gdata.队伍[e]`；`data_字典` 中 `防守队伍序号=5`、`攻击队伍序号=6`，严禁 `no - 1`。`UIFightMain.showPos`（`index.js:65731`）用 `xfx.createClass("Hero" + C.英雄id, ...)`，要求 `C` 是完整英雄对象数组。
- **修复项**（`game/patch/offline-server.js`）：`bumpCounter`/`counterAdd` 支持正负增量；`ensureTestItems` 置 `资料.白名单=1` 并补 8 张挑战券；`pvpOpponent`/`pvpGradeOf` 从真源样本与 `data_竞技场` 取对手与段位；重写 `Team.getTeam`/`Team.setup_save`/`Pvp.challenge`/`Pvp.fightResult`/`Pvp.getRecord`/`Pvp.exchange`/`Pvp.buyPvpTimesByDiamond`/`Pvp.exchangePvpTimesByTicket`。
- **验证**：离线脚本 `game/tools/pvp_flow_test.js` 11/11 PASS；实机 `emulator-5556` 验证排行、挑战名单、挑战券补充、进攻阵容设置、挑战与战斗结算（胜/负）、挑战记录、商店兑换全链路无 JS 异常，不再出现 `this.classStorage[e] is not a constructor`；190/190 回归 0 异常。

## 10. 自动存档、招募令、商店列表与莱塔全资源位补齐（2026-12-29）

- **自动保存机制**：旧版仅有 `resp.code === 0` 时 `saveState()`，且未把客户端 `window.gdata` 变化同步回来。现改为 `OfflineSocket.request` 每次响应（含条件码）都 `saveState()`，另加 `setInterval(syncFromClientAndSave, 2000)`、`cc.game.EVENT_HIDE` 与 `beforeunload` 兜底；`loadState()`/`handle()` 归一化英雄对象并迁移旧存档。抽卡奖励以 `类型:"宝宝"` 写入 `gdata.背包`、更新 `召唤角色`/`获取宝宝`/`获得<宝宝名>`/`抽卡没三星`/`招募令获得<活动日期>` 计数；幼儿园 `baobaoGrowup` 孵化后的英雄写入 `gdata.英雄`。`game/tools/gacha_save_test.js` 18/18 PASS，包含重启后英雄/宝宝/计数保留。
- **招募令（`Game.getUpHero`）**：客户端 `UIDragonCarMain` 的 `bindMessage("Game","getUpHero")` 读 `t.奖励` 中 `类型:"宝宝"` 的条目、`CItem.getBaoBaoBasedata(id).星级`，并写 `xfx.data.diamondRewardList` 后播抽卡视频，视频结束或点「跳过」才 `emit("钻石抽奖")` → `showReward()` 弹头像。三处缺陷已修：
  1. 服务端 `getUpHero` 本地实现为 `gacha(1, "ticket", "up")`，消耗 `消耗品 id=7` 单抽券；
  2. `招募令获得<活动日期>` 仅在抽中 `data_字典.抽卡概率up保底` 指定 UP 角色（10 茜蒂恩）时 +1；旧版每次抽取都 +1 会让客户端把 `getController("招募令").selectedIndex` 切到 0 并隐藏按钮；
  3. 部分环境 VideoPlayer 不触发 `completed`，补丁在 `getUpHero` 响应后 3.5 秒检查 `UIReward` 是否可见，不可见则关闭视频兜底调用 `xfx.Main.showReward(xfx.data.diamondRewardList)`。实机确认「获得物品」弹窗显示宝宝头像，连续抽取正常。
- **商店列表字段**：客户端 `Shop.getItems`/`Shop.refresh` 回调读 `t.gdata.金币商店`/`虹石商店`，旧版只返回 `r.list`，进入感召殿时抛 `Cannot read property 'length' of undefined` 并反复触发 `Mail.list`。现 `ensureShopLists(g)` 按 `data_商店_金币`/`data_商店_虹石` 生成带 `可购买`/`限购次数`/`折扣` 的数组，`isCoinShop()` 同时兼容 `"金币"` 与 `"1"`，`Shop.buy`/`refresh` 同步限购计数。
- **单个角色所需全部资源位（以 15 号莱塔为样板）**：
  - **FairyGUI 11 个图标槽**（`魔女资源` 包，均以 `<id><名称><本体>` 开头）：魔女图标、外出中、宝宝头像框、碎片、排队框、必杀技、必杀技激活、奇遇按钮、相册、Q版人物、校园移动；hook `fgui.UIPackage.getItemURL` 动态注入 `PackageItem`。
  - **3 组 spine**：`spine/人设/015jianduw_person`、`spine/Q版/015jianduw_q`、`spine/宝宝/015jianduw_*`；hook `cc.resources.load` 返回合成 `sp.SkeletonData`。
  - **4 个客户端硬编码映射**：`xfx.Main.nameChange`/`QNameChange`/`actionNameChange`/`newHero`，字符串 `"莱塔箭毒蛙"` 映射到 `015jianduw_*`。
  - **战斗类**：`xfx.addClassLoader("Hero15", Hero15)`（继承 `Hero14`，`skillAttack` 置空以免借用菲儿专属必杀视频/配音），供 `UIFightMain.showPos` 的 `xfx.createClass("Hero" + 英雄id)` 使用。
  - **视频**：原版自带 `video/15莱塔毒箭蛙视频` 与反转视频，无需补。
- **Cocos 2.4 JSB 关键坑**：`new sp.SkeletonData()` 与 `sd.reset()` 均触发 `this.__initProps__ is not a function`，改用 `Object.create(sp.SkeletonData.prototype)` 并直接初始化 `_skeletonCache`/`_atlasCache`/`_skeletonJson`/`_atlasText`/`textures`/`textureNames`/`scale`；`cc.resources.load(path, sp.SkeletonData, cb)` 的第二个参数是 CCClass 函数，包装器必须按三参形式区分 `type` 与 `callback`，否则会把类型当回调调用。立绘 `game/patch/laita-portrait.png`（600×900）由原版视频帧裁制，随包写入 `assets/assets/resources/laita_portrait.png`。
- **最终验证**：`node --check`、190/190 回归 0 异常、`gacha_save_test.js` 18/18、`pvp_flow_test.js` 11/11；实机 `emulator-5556` 确认莱塔头像+立绘、招募令头像弹窗、抽卡后重启存档保留、商店/感召殿无 JS 异常。
