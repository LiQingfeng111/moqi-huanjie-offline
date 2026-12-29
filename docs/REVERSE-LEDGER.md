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

- `game/patch/offline-server.js`：提供 `OfflineSocket`、本地存档 `mfkwg_offline_save_v1`、协议兼容的 `encodeResponse`（含 `\uXXXX` 转义）、热更新屏蔽、广告/支付 stub、beta 通道强制。
- `game/tools/build_offline.py`：解密原 `index.jsc` → 前置注入 `OFFLINE_SYSDATA` / `OFFLINE_INITIAL_STATE` 与补丁 → gzip → 按 Cocos 长度尾格式 XXTEA 重加密 → 重建 APK。

## 6. 当前状态与已知缺口（持续更新）

- 已验证：APK 解包/回包格式正确，原生 XXTEA 解密通过，日志出现 `[offline-server] installed, sysdata tables=68`，游戏进入加载画面。
- 待修复：
  1. `xfx.GSys` 是类对象，静态 `getPF` / `getChannel` 覆盖时机需晚于 `xfxsdk.js` 完整初始化；否则仍走 TapTap 分支与热更新检查。
  2. 用 debug keystore 重签会触发 TapSDK 签名校验 Toast，需在 Java 层屏蔽 TapSDK 初始化，或改包名/独立构建。
  3. 171 个 action 中仅覆盖登录、进场、抽卡、关卡、签到、建筑等纵向切片，其余走通用兜底；需按 `bindMessage` 逐项补齐并登记缺口。
  4. 对照模拟器必须与测试机隔离：**禁止**把修改版 APK 覆盖安装到对照模拟器。
