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
  - 已实现的核心 action：`Index.index`、`Player.login/loginChannel/reg/entergame/reEntergame/rename/setNewPlayerStatus/setNewPlayerStep/finishGuide/setIcon/setIconFrame/setPanelRole/refreshPhysical`、`Game.coinDraw/diamondDraw/addCount/storyReward/getPlayerInfo/getRedPoint`、`Gate.win/battleResult/fightResult`、`Activity.Sign`、`Building.startUpgrade/upgrade`、`Task.getRewardTaskList`、`Hero.updateFeeling/setReliabilityTrue`、`Mail.list`、`Friend.getApplyList`；其余 184 个 `bindMessage` 监听走通用兜底（返回最新 `gdata`、`red_point`、`mail_list`、`friend_apply_list`、`new_chat_list`、`new_guild_chat`、`list`/`info`/`data`）。
- `game/tools/build_offline.py`：解密原 `index.jsc` → 前置注入 `OFFLINE_SYSDATA` / `OFFLINE_INITIAL_STATE` 与补丁 → gzip → 按 Cocos 长度尾格式 XXTEA 重加密 → patch `classes2.dex` 中 `org.xfx.plugin.taptap.Channel.init()`（整段 130 code units 置 nop + `return-void`，并重算 SHA-1 与 adler32）→ 重建 APK。
- 构建后处理：`zipalign -f -p 4` → `apksigner sign --ks ~/.android/debug.keystore`。

## 6. 当前状态与已知缺口（持续更新）

- 已验证（测试机 `emulator-5556` / AVD `avd30test`，签名 `5e9602b7...`）：
  1. 原生 XXTEA 解密通过，`[offline-server] installed, sysdata tables=68, getPF=beta, getChannel=beta`。
  2. TapSDK 签名校验 Toast 已消除（仅剩非致命 `TapPayment has not been initialized`）。
  3. beta 登录页 `offline`/`123456` 登录成功，角色命名 `yuanzh` 成功，进入新手剧情。
  4. 新手剧情 `序章第三部分` → `序章第四部分`（战斗教学）→ `第一章第一部分` 可正常推进；剧情选项、好感度回调（`Game.addCount` / `Hero.updateFeeling`）正常。
  5. 主场景（舍间）完整渲染：顶部等级/经验/能量/金币/虹石、任务/活动/悬赏/充值/邮件/签到/助手/回想、底部 舍间/校园/伙伴/冒险/龙车；仓库等二级界面可打开，无 JS 异常。
- 已修复的关键问题：
  - `GSys.getPF()` / `getChannel()` 覆盖时机（在 `xfx.init` 包装中再确认一次）。
  - `socketDecode` 二进制 Base64 编码错误（改为 `base64Bytes`）。
  - 主界面默认响应缺 `new_chat_list` / `new_guild_chat` 导致 `index.jsc:75665` TypeError。
  - `setNewPlayerStatus` 未更新 `gdata.资料.新手状态` 导致命名弹窗死循环。
  - `Game.storyReward` 返回空奖励数组会导致引导停在奖励节点，现返回非空奖励。
  - `跳过引导` 在战斗教学节点残留黑屏遮罩，现由 `cc.director.emit` 包装干净收尾。
- 已知缺口：
  1. 184 个 `bindMessage` 监听中，除上述纵向切片外仍为通用兜底；商城、工会、晶石迷宫、竞技场、放置、幼儿园养成等深度玩法需按真实响应 schema 逐项补齐。
  2. `classes2.dex` 补丁基于绝对偏移 `0x0C4478`，属于脆弱补丁；后续应改为 smali/反编译级修改或独立包名构建。
  3. 完整新手引导含交互点击步骤（扩建床位、育成加速等），单机版沿用原版 UI 流程；测试主场景时使用了 `新手状态=7` 的存档 shortcut，完整从零开局仍需逐一验证所有交互节点。
  4. 对照模拟器 `emulator-5554` 必须保持原版签名 `7a444065`，**禁止**把修改版 APK 覆盖安装到对照机；所有测试只在 `emulator-5556` / `avd30test` 上进行。
