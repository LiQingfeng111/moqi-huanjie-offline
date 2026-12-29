# 魔法祈幻界 · 离线单机体验与测试入口

> 面向真实试玩验收。对应构建：`.local/build/mfkwg-offline.apk`（见 `artifacts-manifest.md` 最新 SHA-256）。
> 测试机分辨率 640×960 / density 320；坐标以该分辨率为准。

## 1. 快速开始

1. 安装 `.local/build/mfkwg-offline.apk`（**不要**覆盖装有原版的对照机）。
2. 首次启动：同意隐私提示 → 等待加载 → 勾选《用户协议》《隐私政策》 → 点击「登录」。
3. beta 账号密码登录：账号 `123456`，密码 `123456`（任意账号密码均可，离线不校验）。
4. 命名角色（如 `yuanzh`）→ 序章剧情 → 右上角「跳过」并确认，即可干净进入主场景（舍间）。
5. 版本串显示 `1.2.723.beta.beta`，代表单机补丁已生效。

## 2. 货币测试层（99999999）

- 补丁层 `topUpCurrencies()` 把 `data_物品_货币商品` 中全部 6 种「货币」锁定为 **99999999**：
  `金币(3)`、`虹石(4)`、`竞技币(1)`、`公会个人奖章(2)`、`能量(5)`、`魂力(6)`。
- 每次请求前后都会补满，商城购买、抽卡、扩建等扣费后显示值仍为 99999999，便于连续实测。
- **原服单一数值真源 `game/data/initial-state.json` 未改动**（仍为金币 3000），测试增益只存在于离线补丁层；体力仍为 `20/20`。
- 查看位置：主场景顶部资源栏（金币、虹石）、背包/仓库（其余货币）。

## 3. 主界面入口坐标（640×960）

| 入口 | 坐标 | 对应协议 / 说明 |
| --- | --- | --- |
| 任务 | (540, 80) | `Task.getMainLineList` / `Task.getActivity` |
| 活动·学院宣传板 | (105, 150) | 公告 / 活动 / 预告三个页签，关闭按钮 (320, 790) |
| 悬赏 | (440, 175) | 悬赏/任务入口 |
| 充值 | (540, 160) | `PayShop.*`，单机模拟，无真实支付 |
| 邮件 | (540, 250) | `Mail.list` / `Mail.read` / `Mail.reward` |
| 首充 | (105, 260) | `PayShop.getChargeGift` 等 |
| 签到 | (540, 335) | `Activity.Sign`，按 `data_账号_签到` 发放 |
| 助手 | (540, 640) | 引导/助手面板 |
| 回想 | (540, 720) | 剧情回想与「下回预告」 |
| 底部：舍间 | (105, 920) | 主场景、建筑、幼儿园 |
| 底部：校园 | (205, 920) | 建筑升级、放置挂机、温泉 |
| 底部：伙伴 | (320, 920) | 英雄、装备强化、送礼 |
| 底部：冒险 | (430, 920) | 关卡、抽卡、巡逻、晶石迷宫、竞技场 |
| 底部：龙车 | (540, 920) | 商店街、珍宝阁、公会、好友 |

## 4. 玩法入口与协议动作索引

| 玩法 | 建议进入路径 | 关键 server.action |
| --- | --- | --- |
| 登录/进场 | 登录页 → 主场景 | `Index.index`, `Player.login`, `Player.entergame`, `Player.reEntergame` |
| 金币/虹石抽卡 | 冒险/伙伴 → 福利院 / 感召殿 | `Game.coinDraw`, `Game.diamondDraw` |
| 关卡战斗与结算 | 冒险 → 关卡 → 出击 | `Gate.enter`, `Gate.win`, `Gate.battleResult`, `Gate.fightResult` |
| 商城购买/刷新 | 龙车 → 商店街 / 珍宝阁 | `Shop.getItems`, `Shop.buy`, `Shop.buyItem`, `Shop.refresh` |
| 建筑升级 | 舍间 / 校园 → 建筑 | `Building.startUpgrade`, `Building.update`, `Building.Idle` |
| 放置挂机/温泉 | 校园 → 值勤 / 温泉招待 | `Idle.start`, `Idle.update`, `Idle.reward`, `Idle.hotSpring*` |
| 巡逻 | 冒险 → 校外巡逻 | `Patrol.start`, `Patrol.callback`, `Patrol.reward` |
| 英雄/装备 | 伙伴 → 角色 / 装备 | `Hero.*`, `Equip.*`, `Team.*` |
| 幼儿园 | 舍间 → 魔女幼儿园 | `Kindergarten.extend/upgrade/train/baobaoGrowup/unlock/useSpeedItem` |
| 晶石迷宫 | 冒险 → 晶石迷宫 | `Maze.getinfo`, `Maze.search`, `Maze.chooseRoute`, `Maze.synthesis`, `Maze.battleResult` |
| 竞技场 | 冒险/龙车 → 竞技场 | `Pvp.getOpponent`, `Pvp.challenge`, `Pvp.fightResult`, `Pvp.exchange*` |
| 公会 | 龙车 → 公会 | `Guild.list`, `Guild.create`, `Guild.apply`, `Guild.getInfo`, `Guild.*` |
| 任务/签到/邮件/好友 | 主场景侧栏 | `Task.*`, `Activity.Sign`, `Mail.*`, `Friend.*` |

## 5. 未解锁 / 未闭环清单（如实登记）

协议与响应层已 **190/190 按原服真源覆盖**（141 个本地状态机 + 189 条原服真实响应模板），但下列内容在全新初始存档下**尚未逐屏实机跑通闭环**，原因与预期表现如下：

1. **公会（`Guild.*`）**：初始 `公会id=0`，未加入公会；原服相关操作返回「会员状态异常 / 找不到指定的公会」等条件错误。离线版忠实还原这些提示；创建/加入公会后的管理、成员审批、公会战未逐屏实测。
2. **晶石迷宫深层玩法（`Maze.chooseRoute` / `synthesis` / `applyGuildSupport` / `battleResult`）**：进入迷宫前置条件与深层事件、合成、公会支援需要对应进度与道具；入口可打开，完整探索闭环未实测。
3. **竞技场（`Pvp.challenge` / `fightResult` / `exchange*`）**：新号缺挑战券与解锁条件，原服返回「竞技场挑战券不足」；离线版保留该提示，实际对战与排名结算闭环未实测。
4. **放置挂机与温泉招待（`Idle.*`）**：需要先派遣英雄/解锁区域，原服对未挂机区域返回「该区域尚未挂机」；挂机收益与温泉招待全流程未实测。
5. **幼儿园育成（`Kindergarten.*`）**：床位扩建、宝宝培养与加速依赖序章/新手阶段交互，完整育成链路未逐项验证。
6. **装备强化/合成与英雄进阶（`Equip.*` / `Hero.upgrade*` / `Item.mix*`）**：需要具体英雄、装备与材料数据；响应已按真源覆盖，但组合操作未逐屏实测。
7. **好友与聊天（`Friend.*` / `Chat.*`）**：单机模式下无其他真实玩家，好友申请与私聊/公会聊仅保留空列表与本地响应，无法做真实双人交互。
8. **充值与月卡（`PayShop.*` / `Activity.RewardMouthCard`）**：单机模式有意屏蔽真实支付，仅模拟响应；月卡/礼包领取依赖购买状态。

### 单机模式有意屏蔽（非缺陷）

- TapTap 登录与 TapSDK 签名校验（改用 beta 本地账号系统）
- 热更新（直接使用包内资源）
- 广告、真实支付、云存档、Bugly 上报
- 联网排行榜与实时聊天

### 已知技术债

- `classes2.dex` 中屏蔽 TapSDK 的补丁基于绝对偏移 `0x0C4478`，换版本会失效。
- 为提升可玩性，部分本地状态机在「新号未满足条件」时返回 `code=0` 与空列表，而原服同条件会返回业务错误码；若发现某入口提示与原版不一致，请记录反馈。
- 15 号角色「莱塔」在 FairyGUI `魔女资源` 包中无对应头像图标（原版资源本身缺失），列表卡片为空占位；其余 14 名角色头像、立绘、名字、属性、资质与技能均已还原并实机验收。

## 6. 存档与重置

- 存档键：`mfkwg_offline_save_v1`（Cocos `cc.sys.localStorage` → `/data/data/com.keiwangai.mfkwg/databases/jsb.sqlite` 的 `data` 表）。
- 删除存档回到全新开局（**仅测试机**）：

```bash
adb -s emulator-5556 shell am force-stop com.keiwangai.mfkwg
adb -s emulator-5556 shell "sqlite3 /data/data/com.keiwangai.mfkwg/databases/jsb.sqlite \"delete from data where key='mfkwg_offline_save_v1';\""
```

- 或直接在测试机卸载重装 APK。
- **严禁**把离线包覆盖安装到对照机 `emulator-5554`（原版签名 `7a444065`）。

## 7. 反馈格式

遇到问题请按下面格式给我，便于按优先级定位修复：

```text
入口路径：底部「冒险」→「晶石迷宫」→「搜索」
操作：点击「搜索」/ 购买 x1
现象：按钮无响应 / 弹窗报错 / 数据与预期不一致（附截图）
```
