# L2 不可重建大文件清单（project-rules v2）

本仓库只保存 L0 源码、单一数值真源与可复现配置；L1 中间产物与 L2 大文件不进 Git。

| 文件 | 分类 | 大小 | SHA-256 | 说明 / 拉回方式 |
| --- | --- | --- | --- | --- |
| `魔法祈幻界-1.2.723-com.keiwangai.mfkwg.apk` | L2 | 358,263,951 B | `29f6360386b4b019bf6dc74334c66c535916e379d385a699432940ce7cafc1bb` | 原版安装包，仅本地保留；从用户原始素材复制，不上传远端 |
| `.local/build/mfkwg-offline.apk` | L1/L2 构建产物 | 358,367,765 B | `369cd15e9e8b35f79ec14b0e31734a0c4444e6d663f4c0a50c45f2baeb43b9d4` | 由 `game/tools/build_offline.py` 从原版 APK 重建，含 99999999 单机体验货币层 |

## L0 补丁与构建脚本

| 文件 | SHA-256 |
| --- | --- |
| `game/patch/offline-server.js` | `d0f5694e47f9fd0b78371e9fe10737c252133cd5b7b427c66fa92dbf84c9e669` |
| `game/tools/build_offline.py` | `5f5db36870e20c47c32de5a09aae3069e12c004255cd0be0ee20f6d77717be8b` |

## L0 全量动作真源（原服探测）

| 文件 | SHA-256 | 说明 |
| --- | --- | --- |
| `game/data/action-catalog.json` | `57fd05c978b07fc5edde60fe97e63dbb48bf7e1efa2c3a30a228474ec049487e` | 静态提取 190 处 `wsSend` / 236 处 `bindMessage` / 196 个唯一 `(server, action)` |
| `game/data/action-schemas.json` | `3ad0dc78400fa6b16260b2f0bf850d61218137d0e897a48fb8008315a11d4226` | 原服两轮探测 189 个 action 的真实响应结构、code/msg |
| `game/data/action-rules.json` | `0abb78f0f794455b38a1ec94a0306046116f1fe73c5317f8ef3047ede8b5b3c5` | 压缩规则表（189 条，含请求参数与额外响应字段） |
| `game/data/action-samples.json` | `f41289990d803c07bfb1f643048b3f3fad661fbb6a3d694d0e65c9d84f0ecbf2` | 注入 APK 的原服真实响应模板库（189 条，98 条 code0） |

## L0 单一数值真源

| 文件 | SHA-256 | 来源 |
| --- | --- | --- |
| `game/data/sysdata.json` | `3abc284c5644ee3a877639e0c79531d0de2f40dfac59f12d5139b8c3f80db81f` | 原服 `Index.index` 响应中的 `sysdata`（68 张配置表） |
| `game/data/initial-state.json` | `ed88dcfc7a5d9fb89b5e725dd77f2770f9fdf1d1a08c479577472811aec146c8` | 原服 `Player.loginChannel` + `Player.entergame` 初始 `gdata` |

## 重建命令

```bash
python game/tools/build_offline.py
# 输出 .local/build/mfkwg-offline-unsigned.apk
# 再执行 zipalign -p 4 与 apksigner sign（详见 docs/REVERSE-LEDGER.md）
```

> 注意：离线版必须使用独立包名或独立签名，禁止覆盖对照模拟器中的原版应用。
