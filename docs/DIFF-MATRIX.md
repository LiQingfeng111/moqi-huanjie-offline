# 原版 vs 离线单机 · 全功能差异矩阵

> 本文记录以 REA 证据化方法对「原版正常运行的游戏」与「本地离线单机版」逐功能对比的结果、差异处置与复现方式。
> 对照基准：原版 APK `1.2.723`（官方测试服 `ws://111.230.14.39:10001`，对照模拟器 `emulator-5554` 原版签名 `7a444065`）。
> 离线版：`.local/build/mfkwg-offline.apk`（`emulator-5556`），客户端 JS /Fairygui/美术资源与原版完全一致，仅替换 `xfx.GSocket` 网络层。

## 1. 对照方法（三层证据）

1. **静态层**：`game/decompiled/` 全量 9 个解密 JS（4.8 MB）+ `game/data/asset-index.json`（1834 资源条目），确认客户端渲染、UI 绑定、文本来源逐字一致。
2. **协议层（核心）**：`game/tools/shadow_probe.py` 以独立随机测试账号向原服发起「真实开局预热 + 190 个 `wsSend` 全量动作」共 201 步，响应按 `server`/`action` 严格匹配（跳过服务端主动推送），沉淀原服真源；`game/tools/gen_action_samples.py` 合并生成 `game/data/action-samples.json`（190 动作 / 128 条 code0 / 56 条含真实业务字段）。
3. **实机 UI 层**：两台同分辨率（640×960 / density 320）模拟器逐入口巡检截图；对照机登录页为 TapTap 手机号登录（需真实短信验证码），离线版为 beta 本地账号登录，其余游戏内画面共用同一套 UI 与资源。

## 2. 量化结果

| 指标 | 整改前 | 整改后 |
| --- | --- | --- |
| 原服真源模板 code0 动作数 | 98 | **128** |
| 含真实业务字段的模板数 | 33 | **56** |
| 影子对照 201 步完全一致 | 54 | **107** |
| 离线误报（原服 code0、离线报错） | 8 | **0** |
| 码/提示不一致 | 4 | **8**（详见下表，均为条件/参数差异） |
| 仅多返回良性业务字段 | 40 | 42 |
| 离线条件放宽（原服报错、离线成功） | 66 | **44**（含体验层有意放宽） |
| 190/190 自动化回归 | 通过 | **通过（0 异常）** |

**实机 UI 巡检**：在 `emulator-5556` 以独立干净会话逐个打开任务、学院宣传板、邮件箱、签到、校园、伙伴、冒险、龙车/仓库共 8 个主入口，**全部 0 JS 异常**，画面、文案、立绘与道具图标显示完整；与原版对照机 `emulator-5554` 的启动页/Logo/背景/健康忠告逐像素一致，仅版本串（`1.2.723.beta.beta` vs `1.2.723`）与登录方式（beta 账号 vs TapTap 手机号）为第 4 节有意差异。

## 3. 已修复的功能差异

| 类别 | 差异现象 | 修复方式 |
| --- | --- | --- |
| 响应字段缺失 | `Game.coinDraw`/`addCount`、`Shop.getItems`、`Pvp.getRank`、`Maze.getinfo`/`setTeam`/`soulShopList`、`PayShop.*`、`Player.getOfflineTask`/`getRegDate` 等缺原服字段，客户端读到 undefined | `handleInner`/`handle` 对所有响应统一调用 `applyExtra`，按真源模板补齐 `tips`、`玩家资料`、`剩余刷新时间`、`pvp_list`、`maze_*`、`充值列表`、`礼包列表`、`orderInfo`、`offline_list`、`regdate` 等；删除无根据的 `list/info/data` 兜底 |
| 错误码串台 | `Idle.*` 报 40005、`Maze.*` 报「未加入公会/缺少敌人数据」、`PayShop.*` 报「非法会员」、`Gate.lose` 报「没有进行中的关卡」 | 按影子真源逐动作重写条件码与提示；状态机主动报错时不再被模板 msg 覆盖 |
| 英雄资源全空 | 旧版英雄对象缺 `英雄id`/成长/装备部位，导致 `getHeroBasedata` 返回 undefined、角色页抛 TypeError | `makeHero`/`normalizeHero`/`normalizeHeroes` 按原服结构补齐，旧存档自动迁移；抽卡排除无技能单位 1001 |
| 签到 | 可无限重复签到 | 按本地日期记录 `X.签到日期`，重复签到返回 `-1 今日已签到`（与原服一致） |
| 装备强化 | 直接扣金币，无强化石校验 | 按 `data_物品_道具` 强化石 `14` 校验，缺石返回 `-1 强化石必须大于0`，满级返回 `-1 当前装备已达到强化上限` |
| 背包扩容 | 用错误 key 查配置表，稳定返回默认消耗 | 按 `类别=道具/装备/材料扩容` + 递增次数查 `data_道具与装备_扩充消耗`，配置缺失返回 `-1 扩容配置缺失` |
| 幼儿园加速 | 无加速道具仍成功 | 按孵化加速道具 `16` 与床位校验，缺失返回 `40006 非法使用道具` |
| 邮件 | 对不存在的邮件 id 静默成功 | 按 `mail_list` 校验，返回 `-1 没有此邮件` / `-1 邮件奖励已领取` |
| 公会 | 未建会时 `Guild.create`/`getInfo` 等无条件成功或串台 | 未建会按真源返回条件码；`Guild.create` 真正创建公会、写入 `资料.公会id/公会名称`，建会后可改名/宣言/设置/退出，并联动迷宫公会支援 |
| 竞技场 | `Pvp.challenge` 无条件成功、`fightResult` 固定报挑战券不足；队伍索引 `no-1` 与客户端 `gdata.队伍[e]` 错位；`Team.getTeam` 返回 id 导致战斗创建 `Hero` 报错；结算缺 `原积分`/`新积分`/`奖励[0].数量`；挑战记录缺 `list` | 按字典 `攻击队伍序号=6` / `防守队伍序号=5` 直接索引 `gdata.队伍[no]`；`Team.getTeam` 按对手 `队伍` 实例 id 映射回 `opp["英雄"]` 完整英雄对象数组；`Pvp.challenge` 校验并扣 `竞技场次数`、生成 `taskid`；`Pvp.fightResult` 支持 `"win"`/`"lose"` 并按 `data_竞技场` 计算积分与竞技币；`Pvp.getRecord` 返回 `list`；`Pvp.exchange` 支持数量/限购；虹石与挑战券补充次数按字典递增并消耗 `消耗品 id=8`；测试层置 `资料.白名单=1` 并补 8 张挑战券以直接体验 |
| 挂机与巡逻 | `Idle.*`/`Patrol.*` 一律 40005 或串台 | 派遣英雄去重校验（`只能放置不同的角色`）、地区校验、按实际派遣状态结算；`Idle.update`/`callback` 未派遣返回 code=0、`Idle.reward` 返回 `该区域尚未挂机` |
| 商城与任务 | `Shop.buyItem`/`refresh`、`Task.oneKeyRewardActivity` 提示与原服不符 | 按商品表与限购校验；`refresh` 消耗返回 `40004 道具数量不足`；活动奖励无可领项按真源返回 `-1 暂无可领取的活动奖励` |
| 温泉招待 | 未招待时 40005 / 串台 | `hotSpringInvite` 校验英雄（40005 非法英雄数据），`hotSpringAdvanced*`/`hotSpringReward` 未招待返回 `-1 当前没有英雄在温泉招待中` |
| 月卡与实名 | `rewardMonthCard`/`resetPwd`/`validateIdCard` 固定报错 | `rewardMonthCard`/`resetPwd` 成功并写状态；实名校验按存档 `idcard` 判定，错误返回 `-1 身份证码有误，请重试` |
| 存档与自动保存 | 旧版仅 `code===0` 时保存，抽卡/状态变化可能丢失；未同步客户端 `gdata` | 每次协议请求返回即落盘，客户端 `wsMessage` 同步覆盖 `window.gdata` 后立刻 `flushSave()` 回写并落盘（+30ms 兜底），每 250ms 高频同步，`结束战斗`/`引导结束` 等关键事件、`EVENT_HIDE`/`EVENT_SHOW`/`beforeunload`/`pagehide` 兜底；抽卡返还 `类型:"宝宝"` 奖励写入 `gdata.背包` 并同步 `召唤角色`/`获得<宝宝名>` 等计数，抽中角色同时登记进 `gdata.英雄`；幼儿园孵化产物写入 `gdata.英雄` 且奖励返回英雄实例 id（`UIIcon` 可读）；重启后英雄/宝宝/计数/关卡/剧情标记保留（29/29 回归通过） |
| 招募令与抽卡头像 | `Game.getUpHero` 未本地实现，点击后不出头像；`招募令获得<活动日期>` 误在每次抽取时 +1 导致按钮被客户端隐藏；抽卡视频在部分环境不触发 `completed`，奖励弹窗永不出现；招募令随机抽而非固定当期 UP | `getUpHero` 走 `gacha(1, "ticket", "up")` 按 `data_字典`「抽卡概率up保底」=10 与 `data_抽卡`「概率up角色」固定给当期 UP 茜蒂恩（10 号）的 `类型:"宝宝"` 奖励，点击即完成付费不扣单抽券；`招募令获得20250924` 计数 +1 使按钮切为「已获得」；视频未完成时 3.5 秒兜底直接 `showReward()` 弹出头像；实机连续抽取头像正常显示 |
| 新手初始角色 | 原服新号 `gdata.英雄` 为空，需走完引导抽卡并幼儿园孵化才有第一个角色，直接打开角色仓库为空 | 体验层 `ensureStarterHeroes` 为新档预置 1 号露丝（`data_字典`「新手金币抽卡英雄ID」=1）、3 号莉莉、2 号卡莉欧并编入 1/5/6 队；老存档若英雄为空也会补齐；抽卡不再需要孵化即可在「魔女仓库」看到角色 |
| 商店列表 | `Shop.getItems` 只返回 `r.list`，客户端读 `t.gdata.金币商店`/`虹石商店` 报 `Cannot read property 'length' of undefined` | 按 `data_商店_金币`/`data_商店_虹石` 生成 `gdata.金币商店`/`虹石商店`（含 `可购买`/`限购次数`/`折扣`），`type` 同时兼容 `"金币"` 与 `"1"`；感召殿与商店页无 JS 异常 |
| 悬赏与孵化计数 | `Kindergarten.baobaoGrowup` 未写 `统计["孵化角色"]`，客户端悬赏进度恒为 0、点领取无响应；`Task.rewardActivity` 只查 `data_任务_活动`，找不到来自 `Task.getRewardTaskList` 真源 `任务_悬赏` 的 id（如 2018），返回「数据异常」 | 孵化成功时 `bumpCounter("孵化角色", 1)`；领奖按 `data_任务_活动` 与 `Task.getRewardTaskList` 真源 `任务_悬赏` 双表查找，成功发奖并写 `领取_任务_活动_<id>` 计数；实机「幼儿园培育1名宝宝」进度条点亮、领取后显示「已领」并自动切到下一档 |
| 签到奖励名称 | `Activity.Sign` 将非货币奖励命名为「奖励1」等占位名 | 新增 `itemNameOf` 按 `data_物品_*` 查真实名称，实机首日签到显示「小经验瓶 x10」 |
| 重复角色与合体/派遣 | 早期离线版在 `Kindergarten.baobaoGrowup` 按 `英雄id` 去重，同名角色重复孵化被合并回已有实例；抽卡 `ensureHero` 同样按 `英雄id` 复用；`Hero.mix`/`oneKeyMix`/`sell`/`sellBatch` 均返回 `40005` | 按客户端 `CHero.getHerodata` 仅以实例 `id` 索引、`UISuccubaSelect` 允许多实例合体的真源，改为 `addHeroInstance` 每次抽卡/孵化都生成独立实例（`gdata.已拥有英雄` 仍按头像名去重作图鉴）；`heroOf`/`heroById` 改为仅按实例 id 精确定位；`Hero.mix`/`oneKeyMix` 按 `data_角色_升星消耗` 的 `合体值` 消耗重复素材累加合体值，`Hero.upgradeStar` 按该表校验合体值并扣金币升星，`Hero.sell`/`sellBatch` 按 `data_角色.派遣收益/派遣满星收益` 发放真实奖励并清理队伍/看板娘引用；37/37 回归通过 |
| 剧情点「跳过」闪烁 | 早期离线版 `ensureSkipWrapper` 拦截 `跳过引导` 后直接调 `GNewPlayerGuide.end()` + `_talkui.close()`，未走原版黑屏过渡与 `skipGuild` 状态机；`UITalk.onUnBind` 把 `skipGuild` 重置为 `false`，已排队的异步剧情节点（`picTimer` / `loadRes` / `next()`）重新弹出对话气泡与剧情 CG，与主场景逐帧交替闪烁约 3.4 秒 | 先执行原版 `跳过引导` 监听（0.5s 黑屏过渡 + `skipGuild` 状态机），再置 `GNewPlayerGuide.isEnd=true`、`dialogCB` 置空阻断当前章节后续节点，0.6s 后兜底关闭 `UITalk`/`UIBeginerImage`/`UISchoolScene`/`UIKindergartenMain` 与黑屏遮罩，并把 `skipGuild` 恢复为 `false` 让后续章节剧情可正常播放；**不再永久门控 `showGuide`/`showNewPlayer`**。实机从序章第一部分点跳过连续采样 4.5s：仅 1 次黑屏过渡跳变，无闪烁、无残留 |
| 主线关卡卡在「无敌人、计时不走」与剧情全消失 | 客户端 `xfx.Main.checkbeginer` 对 **46 个关卡**（含 1-1 `id=3`）要求 `gdata.引导` 中对应章节已完成，否则 `CFightWithRound.start` 跳过 `beginFight()` 等待 `showGuide(title)` 剧情推进。r4 为修卡死用 `ensureGuideFlags` 一次性把 `GuideScript.script` 全部 72 章塞进 `gdata.引导`，导致 `beginerIsDone` 恒真、**所有剧情被跳过**；同时 `Player.finishGuide` 曾把 `{title:...}` 对象存成字符串 | r5 撤销批量预填，改为逐章标记：`Player.finishGuide` 仅写刚看完的 `{title}` 对象；点「跳过引导」只标记当前 `GNewPlayerGuide.step` 一章，1.2s 短时门控阻断异步重入（之后放行，后续关卡剧情照常播放），0.6s 兜底清理后锁定 `beginering=false` 并在战斗场景主动 `resumeFightAfterSkip()` → `fighter.beginFight()` 兜底启动敌人与计时（同时避免胜利时误走引导分支而不发 `Gate.win`）；r4 旧存档中预填 ≥60 章的自动清空引导标记（保留英雄/关卡/背包），剧情逐章恢复。21/21 专项回归覆盖单章标记、旧档迁移与跳过兜底 |
| 战斗胜利无奖励、不解锁新关卡 | `Gate.win` 处理器误读 `data.stage_id` 与不存在的 `st.奖励`，但 `CGate.win` 实际发送 `gate_id`；`data_关卡` 奖励散落在 `获得金币 / 账号获得经验 / 角色获得经验 / 获得物品装备(array(1,9,14)) / 获得物品道具(概率组) / 一~三星通关奖励`；且未写 `gdata.关卡["普通"][gate_id]`，`CGate.isGateOpened` / `getGateStarList` / `showFirstPassOpenTips` 均读该记录 | 按 `id` 精确查 `data_关卡`，新增 `parseGateDrop/rollGateDrop/gateRewards` 解析 `array(...)` 与概率掉落组，真实发放金币、账号经验、出战英雄魔女经验（按实例升级）、装备/道具与星级通关奖励；写入 `gdata.关卡[类型][gate_id]`（`任务/星级/首次通关/通关次数`）并推进 `普通关卡ID`/`困难关卡ID`；`FightWin.onBind` 按 `货币/经验/魔女经验/其他` 显示结算。21/21 专项回归覆盖 1-1、1-2 连续通关与首次通关不串台 |

## 4. 有意差异（单机模式设计，非缺陷）

| 项目 | 原版 | 离线单机 | 原因 |
| --- | --- | --- | --- |
| 登录方式 | TapTap 手机号/验证码登录 | `beta` 账号密码（`123456`/`123456`，任意均可） | 单机无 TapSDK 与账号服务，且不能依赖外部短信 |
| 版本串 | `1.2.723` | `1.2.723.beta.beta` | 补丁生效标识 |
| 货币 | 原服经济（新号金币 3000） | 6 种货币锁定 `99999999` | 用户要求的体验层，仅存在补丁层；`game/data/initial-state.json` 真源未改 |
| 条件性消费提示 | 金币/虹石不足报错 | 因货币充足不触发 | 同上体验层直接结果 |
| 公会创建 | 新号缺建会材料报「不足」 | 可创建本地公会 | 单机需可玩闭环；未建会时的其余 Guild 动作仍严格返回原服条件码 |
| 付费订单 | 真实支付回调后发货，订单 `待发货` | 点击即完成付费，订单 `已发货`、立即发奖并累计积分/首充/月卡权益 | 用户要求的单机体验：无支付 SDK，客户端 beta 分支轮询 `checkPay` 弹奖励 |
| 新手角色与抽卡入库 | 开局 `英雄` 为空，抽卡得「宝宝」后需幼儿园孵化才进角色仓库 | 开局预置 3 名基础英雄并编队；抽中即同步登记英雄仓库，宝宝仍按原服入背包并可孵化 | 单机需打开即可看到人物与编队出战；不改原服「宝宝」奖励协议 |
| 关卡与加速道具门槛 | `资料.普通关卡ID=2`，商店街/珍宝阁提示「需通关 1-5 开放」；背包无孵化加速道具 | 测试层补 8 个 `孵化加速道具(16)`，`资料.普通关卡ID` 最低提到 7（只升不降，保留后续推图进度） | 仅体验层状态放宽，业务代码零改动；新号可直接进商店街/珍宝阁与幼儿园加速孵化 |
| ¥19.8 招募令 | 限次付费直购，直接获得当期 UP 角色 | `Game.getUpHero` 点击即完成付费，固定给 10 号茜蒂恩，不扣单抽券 | 与客户端提示「招募令每期限1次，直接获得活动角色」一致 |
| 社交/排行榜/充值 | 真实玩家、真实支付、云存档 | 本地状态机 + 真源模板对手/排行，点击即完成付费 | 无外部服务；联网排行榜与双人交互不可复现 |
| 热更新/广告/Bugly | 启用 | 屏蔽 | 单机直接使用包内资源 |
| 写死成本地逻辑审计（奇遇/迷宫/假资料） | `data_事件_奇遇` 10 项、`data_晶石迷宫_*` 6 表与完整 UI 调用链均存在；`Game.rewardOnlineEvent` 真源按事件发奖、`Maze.*` 有状态机 | r5 及以前奇遇 `checkOnlineEvent/onlineEvent` 为空、`rewardOnlineEvent` 写死 100 金币；迷宫 12 动作写死条件码或静态样本快照；`Friend.search`/`Game.getPlayerInfo`/`Player.getGlobalReward`/`itemNameOf` 有假资料与写死错误码。r6 全部按真源表恢复（奇遇 4 类随机事件含 `#` 概率组/消耗/单天限制；迷宫进入/选路/搜索/采集/火把/合成/事件/战斗结算/魂灵行商/重置状态机，写入 `gdata.迷宫`；货币名称查 `data_物品_货币商品`），详见 `docs/HARDCODE-AUDIT.md` | 仅 4 项多人支援/公会申请与无配置表支撑的 `Building.startUpgrade`、`Hero.upgradeRank`、`storyReward` 保留有意简化，逐项在审计清单登记；42/42 专项回归通过 |
| 经验/月卡/队列/星级/招募（r7 五类缺陷） | `data_账号_等级.升级所需经验/体力上限/角色等级上限`、`data_角色_等级消耗`、`data_物品_道具.具体值`、`data_字典「月卡购买奖励/月卡每天奖励」`、`data_提示 101/102/103` + `data_抽卡` | r6 及以前：只累加经验不升级；月卡无生效期可反复购买；2~6 队预填同一批实例且派遣/合体不清队列；英雄实例 id 碰撞导致四星五星互吞；概率档误按「当日召唤次数」取，且短周期计数不轮换。r7 按真源全部修复：连续升级并同步体力/角色等级上限、月卡 30 天限购与真源每日奖励、英雄实例全局唯一序号与跨队去重/派遣清队列、合体素材按客户端 `UISuccubaSelect.getShowList` 的 `isUpStar` 规则筛选、概率列按「本轮保底第 N 次 = 抽卡没三星.总计 + 1」取档 + 39 次保底/活动 UP 50%/十连保底 2 星/日 30 周 490 上限/自然日周一自然月轮换 | 30/30 专项回归 + 6 套全量回归全绿；实机等级 1→2（经验 2/10、体力上限 20→21）、月卡重复购买被拒、十连后伙伴 3→13 人不同星级共存 |

## 5. 剩余差异说明（非功能缺陷）

- **多返回良性字段（42 项）**：离线状态机为可玩性额外返回 `gate_info`、`建筑`、`friend_lately_list`、`guild_history`、`maze_*` 等字段，原服在对应测试条件下未返回；客户端按字段名读取，多余字段不改变 UI 表现。
- **原服主动推送（对照标记 `_pushes`）**：原服在少数响应中夹带服务端推送消息，对照脚本记录为 `_pushes`，离线版无推送、改为本地状态同步。
- **条件放宽（44 项）**：除第 4 节有意差异外，主要是随机抽卡导致两账号英雄集合不同、探测使用通用参数（如 `hero_id=1`、`guild_id=1`）触发原服参数校验；离线版对合法 UI 操作均能返回正确结果，190/190 回归 0 异常。
- **原版资源限制与单机补齐**：15 号角色「莱塔」在 FairyGUI `魔女资源` 包与 `spine/人设` 中均无图像（`asset-index.json` 中仅命中两条莱塔视频，FGUI 包二进制内仅有 1~14 号角色图标），属原版 APK 1.2.723 自身漏打包。离线版从原版自带 `video/15莱塔毒箭蛙视频` 抽帧裁制 `game/patch/laita-icon.png`（160×200 头像）与 `game/patch/laita-portrait.png`（600×900 立绘），随包写入 `assets/assets/resources/`；注入覆盖 **11 个 FairyGUI 图标槽**（魔女图标、外出中、宝宝头像框、碎片、排队框、必杀技、必杀技激活、奇遇按钮、相册、Q版人物、校园移动）、**3 组 spine**（人设/Q版/宝宝）、**4 个客户端名字映射**（`nameChange`/`QNameChange`/`actionNameChange`/`newHero`）与 **`Hero15` 战斗类**。Cocos 2.4 JSB 下 `sp.SkeletonData` 用 `Object.create` 绕过 `__initProps__` 并直接初始化纯 JS 字段；`cc.resources.load` 包装器按三参形式区分 `sp.SkeletonData` 类型与回调。实机伙伴页头像与角色详情立绘均已正常显示；技能/数值原版即完整。

## 6. 复现命令

```bash
# 1) 原服影子玩家采集（需可连官方测试服，独立随机账号，不触碰用户账号/对照机）
python game/tools/shadow_probe.py

# 2) 重建 L0 真源响应模板
python game/tools/gen_action_samples.py

# 3) 190 动作自动化回归
node game/tools/harness.js

# 4) 原服 vs 离线逐步差异报告（输出 .local/verify/shadow-diff.json）
node game/tools/shadow_diff.js

# 5) 190 动作按探测请求逐字段差异（输出 .local/verify/diff-report.json）
node game/tools/diff_actions.js
```

> 所有对照脚本输出均位于 `.local/verify/`（L1，不进 Git）；L0 工具与真源模板均已入仓。
