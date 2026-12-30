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
| 充值 | (540, 160) | `PayShop.*`，点击即完成付费、立即到账，无真实支付 |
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
| 竞技场 | 冒险/龙车 → 竞技场；排行 → 选对手 → 挑战 → 设置进攻队伍 → 开战 → 结算/记录/兑换 | `Pvp.getRank`, `Pvp.getOpponent`, `Team.getTeam`, `Team.setup_save`, `Pvp.challenge`, `Pvp.fightResult`, `Pvp.getRecord`, `Pvp.exchange`, `Pvp.buyPvpTimesByDiamond`, `Pvp.exchangePvpTimesByTicket` |
| 公会 | 龙车 → 公会 | `Guild.list`, `Guild.create`, `Guild.apply`, `Guild.getInfo`, `Guild.*` |
| 任务/签到/邮件/好友 | 主场景侧栏 | `Task.*`, `Activity.Sign`, `Mail.*`, `Friend.*` |

## 5. 全功能对照与有意差异

已通过**原服影子玩家（201 步真实开局 + 190 个 `wsSend` 全量动作）**与原服逐字段对照并修复全部可修复差异，公会、竞技场、挂机/温泉、巡逻、幼儿园、装备强化、迷宫、商城、任务、签到、邮件、月卡等均已实现本地状态机闭环并按原服条件码对齐，详见 [`DIFF-MATRIX.md`](DIFF-MATRIX.md)。

### 单机模式有意差异（非缺陷）

- TapTap 登录与 TapSDK 签名校验 → beta 本地账号系统（`123456`/`123456`），版本串 `1.2.723.beta.beta`
- 6 种货币锁定 `99999999`，因此「金币/虹石不足」类原服提示不会触发
- 热更新、广告、真实支付、云存档、Bugly 上报屏蔽；**充值/礼包/月卡/累计充值奖励改为点击即完成付费**：订单直接 `已发货`，按配置表立即发奖、累计充值积分与首充标记、月卡 +30 天并写 `购买月卡` 统计解锁 VIP 床位，2 秒后由 `checkPay` 弹「获得物品」，不限购、不调支付 SDK
- 好友与聊天、联网排行榜无真实玩家/服务器，采用原服真源静态对手与本地响应
- 公会创建：原服新号缺材料报「不足」，单机可直接创建本地公会；未建会时其余 `Guild.*` 动作仍按原服返回条件码

### 已知限制

- `classes2.dex` 中屏蔽 TapSDK 的补丁基于绝对偏移 `0x0C4478`，换版本会失效。
- 15 号角色「莱塔」在原版 FairyGUI `魔女资源` 包与 `spine/人设` 中均无图像（原版 APK 自身漏打包，仅带两条莱塔视频）；离线版已从原版视频帧裁制补充 `game/patch/laita-icon.png`（160×200 头像）与 `game/patch/laita-portrait.png`（600×900 立绘），覆盖 11 个 FairyGUI 图标槽、3 组 spine、4 个名字映射与 `Hero15` 战斗类，伙伴页头像与角色详情立绘正常显示。其余角色头像、立绘、名字、属性、资质与技能正常。
- 若发现某入口提示与原版不一致，请按第 7 节反馈。

## 6. 存档与重置

- 存档键：`mfkwg_offline_save_v1`（Cocos `cc.sys.localStorage` → `/data/data/com.keiwangai.mfkwg/databases/jsb.sqlite` 的 `data` 表）。
- **自动保存（每操作即落盘）**：每次协议请求返回（含条件码）立即落盘；客户端 `wsMessage` 同步覆盖 `window.gdata` 后立刻 `flushSave()` 回写落盘，再延迟 30ms 兜底捕获 UI 回调中的本地变更；每 250ms 高频同步客户端状态；`结束战斗`/`引导结束` 等关键事件、`EVENT_HIDE`/`EVENT_SHOW`（切后台/回前台）、`beforeunload`/`pagehide` 再兜底保存。抽卡得到的宝宝、幼儿园孵化的英雄、召唤与招募令计数、竞技场战绩、关卡通关记录、剧情逐章标记均在重启后保留。
- **抽卡路径**：龙车 → 城镇 → 感召殿 → 「招募令」（点击即完成付费，固定当期 UP 茜蒂恩，不扣单抽券）或「单抽/十连」（消耗金币/虹石）→ 抽中即同步登记英雄仓库，宝宝同时进背包 → 幼儿园床位育成/加速/收获 → 再获得一份独立英雄实例；点击招募令若视频未自动结束，3.5 秒后兜底弹出「获得物品」头像。
- **重复角色与合体/派遣**：与原服一致，`gdata.英雄` 按实例 `id` 管理，同一角色可重复拥有（抽卡每次生成独立实例、幼儿园重复孵化也算新实例）。重复角色可在伙伴 → 角色详情 → 合体页「一键合体」消耗素材累加合体值，满值后「一键升星」按 `data_角色_升星消耗` 扣金币升星；不再需要的角色可「派遣」离开学院并领取 `data_角色.派遣收益`（五星按 `派遣满星收益`）。`gdata.已拥有英雄` 仅作图鉴/头像解锁判定，按名称去重。
- 删除存档回到全新开局（**仅测试机**）：

```bash
adb -s emulator-5556 shell am force-stop com.keiwangai.mfkwg
adb -s emulator-5556 shell "sqlite3 /data/data/com.keiwangai.mfkwg/databases/jsb.sqlite \"delete from data where key='mfkwg_offline_save_v1';\""
```

- 或直接在测试机卸载重装 APK。
- **严禁**把离线包覆盖安装到对照机 `emulator-5554`（原版签名 `7a444065`）。

## 7. 奇遇与晶石迷宫（r6 真源状态机）

- **奇遇**：主界面每 60 秒按当前界面触发一次 `Game.onlineEvent`，按 `data_事件_奇遇` 的触发界面/发生率/单天限制生成「野外休憩」「希亚抽奖」「修女馈赠」「购入书籍」等事件；领取时按真源扣消耗、按 `#` 概率组发奖。
- **晶石迷宫**：底部「冒险」→ 右侧「迷宫」，开放后按 `data_晶石迷宫_*` 6 张表推进：进入/下一层、选路、搜索、采集、火把、篝火/工作台合成、事件提交、战斗结算、魂灵行商兑换、重置。爬塔层数、背包、负重、饱食度、合成台与今日兑换次数全部写入 `gdata.迷宫` 并随每次操作即时落盘。
- **写死逻辑审计清单**：哪些是必要本地桩、哪些已恢复真源、哪些有意简化，逐项见 `docs/HARDCODE-AUDIT.md`。

## 8. 反馈格式

遇到问题请按下面格式给我，便于按优先级定位修复：

```text
入口路径：底部「冒险」→「晶石迷宫」→「搜索」
操作：点击「搜索」/ 购买 x1
现象：按钮无响应 / 弹窗报错 / 数据与预期不一致（附截图）
```
