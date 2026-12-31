# L2 不可重建大文件清单（project-rules v2）

本仓库只保存 L0 源码、单一数值真源与可复现配置；L1 中间产物与 L2 大文件不进 Git。

| 文件 | 分类 | 大小 | SHA-256 | 说明 / 拉回方式 |
| --- | --- | --- | --- | --- |
| `魔法祈幻界-1.2.723-com.keiwangai.mfkwg.apk` | L2 | 358,263,951 B | `29f6360386b4b019bf6dc74334c66c535916e379d385a699432940ce7cafc1bb` | 原版安装包，仅本地保留；从用户原始素材复制，不上传远端 |
| `.local/build/mfkwg-offline.apk` | L1/L2 构建产物 | 359,211,713 B | `87de818216b6af0c0e0939a5c964ff42a2711873c435b1c6dbae47a916e61655` | 由 `game/tools/build_offline.py` 从原版 APK 重建，含 99999999 体验货币层、每操作即时自动存档、完整英雄对象结构、原服全功能真源对齐、「点击即完成付费」、竞技场全链路闭环、新手基础阵容与抽卡即入仓库（允许重复角色）、招募令固定当期 UP、商店列表补齐、悬赏/孵化计数与签到奖励真实名称、合体/升星/派遣闭环、莱塔图标/立绘补充、体验层关卡与加速道具门槛放宽、剧情跳过闪烁收尾修复、按 `gate_id` 与 `data_关卡` 真源发放战斗奖励并写入关卡通关记录解锁下一关、逐章剧情标记与跳过当前章后自动 `beginFight`（r5）、奇遇事件与晶石迷宫 12 动作按真源表恢复状态机并清理假资料/写死错误码（r6）、经验条满即升级与月卡限购、英雄实例唯一序号与队列跨队去重不吞四星五星、招募概率按本轮保底进度取档与日/周/月轮换（r7） |

## L0 补丁与构建脚本

| 文件 | SHA-256 |
| --- | --- |
| `game/patch/offline-server.js` | `42e03f98f605d142eb931781583fee4ba8e7b3fdbc9b49c151586b7bb1271727` |
| `game/tools/build_offline.py` | `c750beffdf46b14a9d4d95bb17b4081c938fdaa7538cf2ba02ff4c1f474e1c23` |
| `game/patch/laita-icon.png` | `438b53ebc3ac28a50fb610c6cb9ecf80d6befb8bd32055a0dd707e0a6697bb8f` |
| `game/patch/laita-portrait.png` | `79e14147761e02e4d4a5b6cc2120dcf8615c4f44b288be4e76537c1d9c7dd4f9` |
| `game/tools/gacha_save_test.js` | `b938b89dfeeb4bbf97d671e3840b86d29f43a0d0d09cca89a4043fd77ad4902e` |
| `game/tools/pvp_flow_test.js` | `5418843a3a7adde35b0cf6f28d6b468c892ff723a56a238397c04774009774e3` |
| `game/tools/progression_gacha_fix_test.js` | `85c9ad8ffa40b08d8866602d94caa83109aee4383deb366aaec72d7757bf550c` |
| `game/tools/gate_story_save_test.js` | `573851e31ed6121eb2faf99efe49a45527f855fedfa2800e2f2beac2ffe6130b` |
| `game/tools/meeting_maze_test.js` | `641174172d0d88a131adebc1ab835a12bb5a7d175b1847d17ac73ca199d67f8e` |
| `game/tools/gen_action_samples.py` | `a8afcaf59d287db20b0197e1a7724e10bdf1e728d10c7de8f05d64abd340fc15` |
| `game/tools/shadow_probe.py` | `dfe81010857b564e37ccc6b2cc5d86d208c08bfa9711e85501e40dccf749d78f` |
| `game/tools/shadow_diff.js` | `727ef6a91053544350b732adf5a81fff66925b6d662a67a8efcf09b27fdc056b` |
| `game/tools/harness.js` | `c32b5bd6e2325707566e91d8fa787753bd07fbc015e1b840b73f39c72772244c` |
| `game/tools/decompile_all.py` | `4da6c1dce1f5d6eef2d9a045e4ba1169fbf407d425505a25739bfdc1b769d77b` |
| `game/data/asset-index.json` | `1c6683cba2d18a3d946b9df077fbe460abce33c37986832c6157ef9536356bdc` |

## L0 全量动作真源（原服探测）

| 文件 | SHA-256 | 说明 |
| --- | --- | --- |
| `game/data/action-catalog.json` | `57fd05c978b07fc5edde60fe97e63dbb48bf7e1efa2c3a30a228474ec049487e` | 静态提取 190 处 `wsSend` / 236 处 `bindMessage` / 196 个唯一 `(server, action)` |
| `game/data/action-schemas.json` | `3ad0dc78400fa6b16260b2f0bf850d61218137d0e897a48fb8008315a11d4226` | 原服两轮探测 189 个 action 的真实响应结构、code/msg |
| `game/data/action-rules.json` | `0abb78f0f794455b38a1ec94a0306046116f1fe73c5317f8ef3047ede8b5b3c5` | 压缩规则表（189 条，含请求参数与额外响应字段） |
| `game/data/action-samples.json` | `97479a2e3b2d05ff4961d3f2d109eebbf13b07aefbdf7bc458bd996f89bc5bca` | 注入 APK 的原服真实响应模板库（190 条，128 条 code0，56 条含真实业务字段；合并严格匹配影子探测） |

## L0 单一数值真源

| 文件 | SHA-256 | 来源 |
| --- | --- | --- |
| `game/data/sysdata.json` | `3abc284c5644ee3a877639e0c79531d0de2f40dfac59f12d5139b8c3f80db81f` | 原服 `Index.index` 响应中的 `sysdata`（68 张配置表） |
| `game/data/initial-state.json` | `ed88dcfc7a5d9fb89b5e725dd77f2770f9fdf1d1a08c479577472811aec146c8` | 原服 `Player.loginChannel` + `Player.entergame` 初始 `gdata` |

## 源码与资源索引

- `game/decompiled/`：原版 9 个 `.jsc` 解密后的完整 JS（4.8 MB，含 2.2 MB 游戏主逻辑 `assets/assets/main/index.js`、Cocos 引擎、FairyGUI、xfxsdk）。
- `game/data/asset-index.json`：1834 个 APK `assets/` 条目 + 1114 个 Cocos 逻辑资源路径（类型、UUID、import 文件映射）+ 14 个角色 spine 人设目录。

## 重建命令

```bash
# 1) 从原版 APK 重新解密全部源码并刷新资源索引（可选）
python game/tools/decompile_all.py

# 2) 重建离线包（默认从原版 APK 解密；--use-decompiled 使用你改过的 game/decompiled 源码）
python game/tools/build_offline.py [--use-decompiled]
# 输出 .local/build/mfkwg-offline-unsigned.apk
# 再执行 zipalign -p 4 与 apksigner sign（详见 docs/REVERSE-LEDGER.md）
```

> 注意：离线版必须使用独立包名或独立签名，禁止覆盖对照模拟器中的原版应用。
