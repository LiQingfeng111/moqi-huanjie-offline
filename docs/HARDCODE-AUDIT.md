# 写死 / 本地逻辑审计清单（r6）

针对「调用客户端的逻辑有没有写死成本地逻辑」逐项核查 `game/patch/offline-server.js`、客户端反编译源码 `.local/decompile/js/assets/assets/main/index.js`、68 张 `sysdata.json` 配置表与 190 条原服真源样本。

## 一、客户端侧：没有被改成本地假业务

补丁对客户端共有 11 处 hook，全部属于**离线运行环境替换 / 原版缺资源补偿 / 引导状态收尾**，没有把任何 `CGame/CGate/CHero/...` 的 `wsSend` 改成直接改内存（190 个协议请求仍然全部走 `OfflineSocket.request → handle`）：

| 位置 | 处理 | 性质 |
|---|---|---|
| `xfx.GSocket` | 替换为 `OfflineSocket`（复用客户端编码/签名/绑定链） | 离线核心 |
| `xfx.GSys.getPF / getChannel` | 固定 `"beta"` | 绕开 TapSDK，启用客户端自带账号系统 |
| `xfx.GChannel.login` | 本地回调 `cid:"offline_local"` | 同上 |
| `xfx.GAd.*` | noop，`showReward` 直接回调 | 单机无广告，奖励不卡流程 |
| `xfx.GPay.load / pay` | noop | 付费全部走 `PayShop.*` 协议「点击即完成」 |
| `xfx.init` | `hotupdate=false` | 关闭远端热更新，使用包内资源 |
| `Game.getUpHero` 3.5s 兜底 | 视频 UI 仍可见时关闭并直接 `xfx.Main.showReward(diamondRewardList)` | 部分环境 VideoPlayer 不回调 completed 的兼容兜底 |
| `cc.director.emit("跳过引导")` | 保留原版 0.5s 黑屏过渡，标记当前 `GNewPlayerGuide.step` 一章，1.2s 短时门控防异步重入，0.6s 后锁定 `beginering=false` 并在战斗场景 `beginFight()` | 修跳过闪烁与 1-1 卡死；不批量预填章节，后续剧情照常触发 |
| `xfx.Main.nameChange / QNameChange / actionNameChange / newHero` | `"莱塔箭毒蛙"` 映射到 `015jianduw_*` | 1.2.723 原版缺失 15 号角色客户端映射 |
| `Hero15.prototype.skillAttack` | 空实现 | 原版缺 15 号必杀视频/配音，避免借用 14 号专属演出 |
| `fgui.UIPackage.getItemURL` / `cc.resources.load` | 注入莱塔 11 图元与合成 spine 立绘 | 补齐原版缺失的 15 号角色资源位 |

## 二、服务端侧：本轮从「写死」恢复为真源实现（r6）

| 动作 | 原写死实现 | 真源恢复 |
|---|---|---|
| `Game.checkOnlineEvent` | 空函数 | 返回原服样本 `tips:["好像错过了什么有意思的事情……"]` 关闭信号 |
| `Game.onlineEvent` | 空函数，奇遇永不触发 | 按 `data_事件_奇遇` 10 条真源的 `触发界面 / 发生率 / 单天限制次数` 生成事件写入 `gdata.奇遇.事件` |
| `Game.rewardOnlineEvent` | 写死发放 100 金币 | 按 `消耗` 扣减、`奖励` 的 `#` 概率组抽取（如「希亚抽奖」0.1/0.8/0.1）、累加单天次数、清空当前事件 |
| `Maze.getinfo / getRank / setTeam / incrementLayer` | 空函数 + 静态样本快照 | 基于 `gdata.迷宫` 动态状态机，返回 `maze_info / maze_sps_cd / maze_team / maze_increment_layer` |
| `Maze.chooseRoute / search / collect` | 写死 `code=-1 "无效的地区"` / `code=1 "该地区没有可用的搜索配置"` / `"物品不存在"` | 按 `data_晶石迷宫_搜索概率`（12 行）与 `data_晶石迷宫_事件`（29 行）生成地区、搜索条目与采集结果，扣饱食、写迷宫背包与负重 |
| `Maze.useTorch / synthesis` | 只改 `X.maze_state` 或写死错误码 | 按 `data_晶石迷宫_合成公式`（34 行）校验配方、扣材料与饱食、更新篝火/工作台等级耐久；火把从迷宫背包扣除 |
| `Maze.submitEvent / battleResult` | 写死 `"当前没有可提交的事件"` / `"缺少敌人数据"` | 按事件 `类型 / 分支效果 / 事件基础获得` 与 `data_晶石迷宫_层级倍率`（5 行）的普通层/boss 层奖励发奖、推进状态 |
| `Maze.soulShopList / soulShopBuy` | 查 `data_晶石迷宫_魂灵行商` 却固定扣金币 3，无计数 | 按真源 10 件商品的 `类型`（金币/虹石/魂力）扣对应货币、发奖、记 `今日已购` 与 `可购买` |
| `Maze.reset` | 空函数 | 重置爬塔/背包/搜索/合成状态 |
| `itemNameOf` | 货币 5/6 硬编码 `"货币5" / "货币6"` | 查 `data_物品_货币商品` 得真实名称「能量」「魂力」「竞技币」「公会个人奖章」 |
| `Friend.search` | 写死 `id=110500947, 名字="魔法使"` | 按请求 `friend_id` 与 `friend_list` 派生 |
| `Game.getPlayerInfo` | 写死 `"魔法学院" / "离线单机院长"` | 从 `X.guild.名称` 与 `g.资料` 派生 |
| `Player.getGlobalReward` | 写死 `code=-1 "没有奖励"`（与真源 `code=0` 冲突） | 按 `d.key` 查 `g.全局奖励` 发放并防重复 |
| 重复 `addRewardString` | 定义了两次，前者为死代码 | 删除前者，统一按 `parseReward` 口径 |

## 三、有意保留的本地逻辑（非偷懒，逐项说明）

| 项目 | 保留原因 |
|---|---|
| `Index.index` 的 `serverlist`、`Player.login*` | 离线单机无真实服务器/账号体系 |
| `Game.storyReward` 补偿金币+经验 | 原服样本无 `奖励` 字段，但客户端 `bindMessage("Game","storyReward")` 仅在 `奖励.length>0` 时弹 `UIReward`，`UIReward` 关闭时才执行 `_isStoryReward=false; GNewPlayerGuide.next()`；不返回非空奖励会卡住剧情节点 |
| `Building.startUpgrade` 等级+1、`Hero.upgradeRank` 品阶+1 | 68 张配置表中无建筑升级消耗与品阶消耗表；客户端调用点仅发 `name` / `hero_id`，无消耗校验字段 |
| `Activity.getTodayStar / rewardTodayStar` `"活动未开启"` | 与原服真源样本 `code:-1, msg:"活动未开启"` 完全一致 |
| `Maze.applyGuildSupport / helpGuildSupport`、`Guild.apply` 条件码 | 依赖其他在线玩家/公会成员，单机无社交对象 |
| `Game.giftReward` 仅 `code="offline"` 发 1000 金币 | 无礼包码配置表，保留一个本地体验兑换码 |
| `Pvp.getOpponent / getRank` | 排行榜与对手列表沿用真源样本，`Pvp.challenge` 用 `data_竞技场_机器人`（59 行）生成对手，结算/商店/补次数均状态化（11/11 回归） |
| `topUpCurrencies` 锁定 99999999 | 按用户要求提供体验货币层，扣减记入 `resp.扣减` 但余额保持锁定 |

## 四、回归

- `game/tools/meeting_maze_test.js`：**42/42**（奇遇 4 类真源事件、概率组、消耗、单天限制；迷宫 12 动作状态机、存档重启）
- 原有 190/190 协议、37/37 抽卡存档、11/11 竞技场、21/21 战斗/剧情/存档全部通过，已纳入 CI。

## 五、r7 追加真源对齐（无新增写死）

- 升级链路全部读表：`addExp` 读 `data_账号_等级.升级所需经验/体力上限/角色等级上限`；`addHeroExp` 读 `data_角色_等级消耗.升级所需经验`；经验瓶 `useExpItem/oneKeyUpLevel` 读 `data_物品_道具.具体值`（60/300/1500），并保留客户端 `h.升级` 动画标记。
- 月卡读 `data_字典「月卡购买奖励」=货币,4,300` 与「月卡每天奖励」=`货币,4,60;货币,5,50`，`data_商城_礼包` 的「月卡权益」按 30 天生效期返回 `可购=否`；`parseReward` 统一补 `名称`（查 `data_物品_货币商品` 等表）。
- 合体素材筛选严格对齐客户端 `UISuccubaSelect.getShowList` 的 `isUpStar` 规则；英雄实例 id 采用全局唯一递增序号并在加载存档时从最大序号续接，避免重载碰撞。
- 招募概率读 `data_抽卡.概率1-10/11-20/21-30/31-38` 与 `data_提示 101/102/103`，按 `抽卡没三星.总计 + 1` 取档；短周期统计按本地自然日/周一/自然月轮换。
- 新增 `game/tools/progression_gacha_fix_test.js` **30/30** 并纳入 CI，与其余 5 套回归全绿。
