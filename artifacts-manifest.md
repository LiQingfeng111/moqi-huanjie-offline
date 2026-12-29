# L2 不可重建大文件清单（project-rules v2）

本仓库只保存 L0 源码、单一数值真源与可复现配置；L1 中间产物与 L2 大文件不进 Git。

| 文件 | 分类 | 大小 | SHA-256 | 说明 / 拉回方式 |
| --- | --- | --- | --- | --- |
| `魔法祈幻界-1.2.723-com.keiwangai.mfkwg.apk` | L2 | 358,263,951 B | `29f6360386b4b019bf6dc74334c66c535916e379d385a699432940ce7cafc1bb` | 原版安装包，仅本地保留；从用户原始素材复制，不上传远端 |
| `.local/build/mfkwg-offline.apk` | L1/L2 构建产物 | 358,343,189 B | `13cd5302200c9adecbc8cc892dc9c74e1a0cbcd3f91ac193cf7a661c1f60526d` | 由 `game/tools/build_offline.py` 从原版 APK 重建，可随时再生成 |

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
