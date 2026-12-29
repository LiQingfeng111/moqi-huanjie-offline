# 魔法祈幻界 · 离线单机版

基于 **REA 证据化逆向** 复刻的《魔法祈幻界》1.2.723 离线单机体验版。

> 策略：**不重写渲染**，完整复用原 APK 的 Cocos Creator 2.4.14 引擎、FairyGUI 包、美术资源与原版 JS 逻辑，仅将网络层 `xfx.GSocket` 替换为本地离线服务端，并内嵌原服单一数值真源与真实响应模板。
> 当前状态：190/190 个客户端发送动作全部按原服真源覆盖，角色对象（立绘/图标/名字/属性/资质/技能）已按原服真实结构还原，全新开局与全量自动化回归通过，已开启 **99999999 货币体验层**，可直接真实试玩。

---

## 1. 快速体验入口

**体验包**：`.local/build/mfkwg-offline.apk`（L1/L2 大文件不进 Git，SHA-256 见 [`artifacts-manifest.md`](artifacts-manifest.md)）

1. **只在测试机安装**，不要覆盖装有原版的对照机（详见第 6 节）。
2. 启动 → 同意隐私提示 → 等待加载 → 勾选《用户协议》《隐私政策》 → 点击「登录」。
3. beta 账号密码登录：`123456` / `123456`（任意账号密码均可，离线不校验）。
4. 命名角色（如 `yuanzh`）→ 序章剧情 → 右上角「跳过」并确认，即可进入主场景「舍间」。
5. 版本串显示 `1.2.723.beta.beta` 即代表单机补丁已生效。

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

---

## 3. 未解锁 / 未闭环清单（如实登记）

协议与响应层已 **190/190 按原服真源覆盖**（141 个本地状态机 + 189 条原服真实响应模板），但以下重度玩法在全新初始存档下**尚未逐屏实机跑通闭环**，原服新号本身在这些条件下也返回业务错误码，离线版忠实还原：

1. **公会（`Guild.*`）**：初始 `公会id=0`；创建/加入后的管理、成员审批、公会战未逐屏实测。
2. **晶石迷宫深层（`Maze.chooseRoute` / `synthesis` / `applyGuildSupport` / `battleResult`）**：入口可打开，深层事件/合成/公会支援需对应进度与道具，完整闭环未实测。
3. **竞技场（`Pvp.challenge` / `fightResult` / `exchange*`）**：新号缺挑战券与解锁条件，保留原服「竞技场挑战券不足」提示，实际对战与排名结算未实测。
4. **放置挂机与温泉招待（`Idle.*`）**：需先派遣英雄/解锁区域，收益与招待全流程未实测。
5. **幼儿园育成（`Kindergarten.*`）**：床位扩建、宝宝培养与加速依赖序章/新手阶段交互，完整链路未逐项验证。
6. **装备强化/合成与英雄进阶（`Equip.*` / `Hero.upgrade*` / `Item.mix*`）**：响应已按真源覆盖，具体材料组合未逐屏实测。
7. **好友与聊天（`Friend.*` / `Chat.*`）**：无其他真实玩家，仅保留空列表与本地响应，无法做双人交互。
8. **充值与月卡（`PayShop.*` / `Activity.RewardMouthCard`）**：仅模拟响应，月卡/礼包领取依赖购买状态。

### 单机模式有意屏蔽（非缺陷）

- TapTap 登录与 TapSDK 签名校验 → 改用 beta 本地账号系统
- 热更新 → 直接使用包内资源
- 广告、真实支付、云存档、Bugly 上报
- 联网排行榜与实时聊天

### 已知技术债

- `classes2.dex` 中屏蔽 TapSDK 的补丁基于绝对偏移 `0x0C4478`，换版本会失效。
- 部分本地状态机在「新号未满足条件」时返回 `code=0` 与空列表，原服同条件会返回业务错误码；若入口提示与原版不一致，请按 `PLAYTEST-GUIDE.md` 第 7 节反馈。
- 15 号角色「莱塔」在 FairyGUI `魔女资源` 包中无对应头像图标（原版资源本身缺失），列表卡片显示空占位；其详情、技能与数值正常。

---

## 4. 仓库结构（project-rules v2 分层）

| 路径 | 层级 | 说明 |
| --- | --- | --- |
| `game/patch/offline-server.js` | L0 | 离线服务端核心补丁、状态机、存档、货币体验层 |
| `game/tools/build_offline.py` | L0 | 解密/注入/XXTEA 回写/DEX patch/重建 APK |
| `game/tools/decompile_all.py` | L0 | 一键解密原版全部 `.jsc` 并生成资源索引 |
| `game/tools/extract_actions.py`, `probe_server.py`, `gen_action_*.py` | L0 | 动作提取、原服探测、规则与模板生成 |
| `game/decompiled/` | L0 | **全部 9 个解密后的可读 JS 源码**（4.8 MB，含主逻辑 `assets/assets/main/index.js`、Cocos 引擎、FairyGUI、xfxsdk） |
| `game/data/asset-index.json` | L0 | 1834 个资源条目 + 1114 个 Cocos 逻辑路径（类型/UUID/import 映射）+ 14 个角色 spine 人设目录 |
| `game/data/sysdata.json` | L0 | 原服 `Index.index` 的 68 张配置表（单一数值真源） |
| `game/data/initial-state.json` | L0 | 原服初始 `gdata`（金币 3000） |
| `game/data/action-catalog.json`, `action-schemas.json`, `action-rules.json`, `action-samples.json` | L0 | 190 动作目录、189 条原服探测结构与响应模板 |
| `docs/PLAYTEST-GUIDE.md` | L0 | 试玩入口、坐标、玩法索引、未解锁清单 |
| `docs/REVERSE-LEDGER.md` | L0 | REA 证据链、XXTEA 格式、协议、验收与已知缺口 |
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
| 替换/追加角色立绘、图标、音频 | 参照 `game/data/asset-index.json` 的 `spine_character_dirs` 与逻辑路径/UUID 映射 |
| 微调某个 action 的原服响应模板 | `game/data/action-samples.json` |

关键实现要点：

- Cocos `.jsc` 为 XXTEA + gzip，密钥 `4ca968f1-ff7e-48`；回写必须追加 **4 字节对齐补零 + 原始 gzip 长度小端 u32**，否则报 `Can't decrypt code for assets/main/index.jsc`。
- 协议请求 `{"server","action","data","sign"}`，签名 `md5(o + server + action + "y$xQ%!8Mj(PIC1&1z_")`；响应 `Base64(zlib.deflate(JSON))`，中文需 `\uXXXX` 转义并直接对 deflate 字节做 Base64。
- Node 沙箱全量回归：`.local/verify/harness.js` 对 190/190 个发送动作逐一调用 `handle()`，**190 成功 / 0 异常**。

---

## 6. 模拟器隔离规范（重要）

- 对照机 `emulator-5554`：**原版签名 `7a444065`**，仅用于与官方行为对照，**严禁**安装或覆盖离线包。
- 测试机 `emulator-5556` / AVD `avd30test`：独立签名，所有调试、试玩、存档重置只在此进行。
- 离线存档键：`mfkwg_offline_save_v1`（Cocos `cc.sys.localStorage` → `/data/data/com.keiwangai.mfkwg/databases/jsb.sqlite` 的 `data` 表）；重置命令见 `docs/PLAYTEST-GUIDE.md` 第 6 节。

---

## 7. 声明

本项目仅供个人学习、研究与离线兼容性验证，不提供原版安装包，不含任何绕过付费或对外运营能力；原游戏美术、文本与配置版权归原权利人所有。
