"""将离线服务端补丁与单一数值真源注入原版 APK（保持 Cocos XXTEA+gzip 格式）"""
import gzip
import hashlib
import io
import json
import os
import struct
import sys
import zipfile
import zlib

DELTA = 0x9E3779B9
MASK = 0xFFFFFFFF
KEY = b"4ca968f1-ff7e-48"
TARGET = "assets/assets/main/index.jsc"

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC_APK = os.path.join(ROOT, "魔法祈幻界-1.2.723-com.keiwangai.mfkwg.apk")
OUT_APK = os.path.join(ROOT, ".local", "build", "mfkwg-offline-unsigned.apk")
SYSDATA = os.path.join(ROOT, "game", "data", "sysdata.json")
INITIAL = os.path.join(ROOT, "game", "data", "initial-state.json")
SAMPLES = os.path.join(ROOT, "game", "data", "action-samples.json")
CATALOG = os.path.join(ROOT, "game", "data", "action-catalog.json")
PATCH = os.path.join(ROOT, "game", "patch", "offline-server.js")


def to_u32(b):
    b = b + b"\x00" * ((4 - len(b) % 4) % 4)
    return list(struct.unpack("<%dI" % (len(b) // 4), b))


def mx(y, z, s, ke):
    return ((((z >> 5) ^ ((y << 2) & MASK)) + (((z << 4) & MASK) ^ ((y >> 3) & MASK))) & MASK) ^ (((ke ^ z) + (y ^ s)) & MASK)


def dec(data, key):
    v = to_u32(data)
    k = to_u32(key)
    n = len(v)
    s = ((6 + 52 // n) * DELTA) & MASK
    while s:
        e = (s >> 2) & 3
        y = v[0]
        for p in range(n - 1, 0, -1):
            z = v[p - 1]
            y = (v[p] - mx(y, z, s, k[(p ^ e) & 3])) & MASK
            v[p] = y
        z = v[n - 1]
        v[0] = (v[0] - mx(y, z, s, k[e & 3])) & MASK
        s = (s - DELTA) & MASK
    return struct.pack("<%dI" % n, *v)


def enc(data, key):
    b = to_u32(data)
    k = to_u32(key)
    n = len(b)
    q = 6 + 52 // n
    s = DELTA
    while q:
        e = (s >> 2) & 3
        a = b[:]
        a[0] = (b[0] + mx(b[1], b[n - 1], s, k[e & 3])) & MASK
        for p in range(1, n - 1):
            a[p] = (b[p] + mx(b[p + 1], a[p - 1], s, k[(p ^ e) & 3])) & MASK
        a[n - 1] = (b[n - 1] + mx(a[0], a[n - 2], s, k[((n - 1) ^ e) & 3])) & MASK
        b = a
        s = (s + DELTA) & MASK
        q -= 1
    return struct.pack("<%dI" % n, *b)


def gzip_compress(data):
    buf = io.BytesIO()
    with gzip.GzipFile(fileobj=buf, mode="wb", mtime=0) as g:
        g.write(data)
    return buf.getvalue()


def patch_tapsdk_dex(dex_bytes):
    """把 org.xfx.plugin.taptap.Channel.init() 首条指令改成 return-void，
    避免 debug 重签后 TapSDK 弹出「Incorrect package name or signature」并初始化云存档。
    修改后重算 DEX 头部的 adler32 checksum 与 SHA-1 signature。"""
    off = 0x0C4478
    code_units = 130
    assert dex_bytes[off:off + 4] == b"\x54\x50\xb9\x0d", "unexpected Channel.init prologue"
    out = bytearray(dex_bytes)
    # 整段方法体置 nop，避免 ART 校验器仍检查不可达指令中的高寄存器
    out[off:off + code_units * 2] = b"\x00\x00" * code_units
    out[off:off + 2] = b"\x0e\x00"  # return-void
    # 先写 SHA-1 signature（覆盖 offset 12..31），再对最终 [12:] 计算 adler32 checksum
    out[12:32] = hashlib.sha1(bytes(out[32:])).digest()
    out[8:12] = struct.pack("<I", zlib.adler32(bytes(out[12:])) & 0xFFFFFFFF)
    return bytes(out)


def main():
    os.makedirs(os.path.dirname(OUT_APK), exist_ok=True)
    # 默认从原版 APK 解密 index.jsc；传 --use-decompiled 时读取 game/decompiled 中
    # 用户改过的客户端 JS，实现本地源码级更新与扩展。
    use_decompiled = "--use-decompiled" in sys.argv
    decompiled_js = os.path.join(ROOT, "game", "decompiled", "assets", "assets", "main", "index.js")
    with zipfile.ZipFile(SRC_APK, "r") as zin:
        raw = zin.read(TARGET)
        packed = dec(raw, KEY)
        assert packed[:2] == b"\x1f\x8b", "unexpected jsc payload"
        orig_js = zlib.decompressobj(16 + zlib.MAX_WBITS).decompress(packed)
        if use_decompiled:
            assert os.path.exists(decompiled_js), "run decompile_all.py first"
            orig_js = open(decompiled_js, "rb").read()
            print("using decompiled source:", decompiled_js)

        sys_txt = open(SYSDATA, "r", encoding="utf-8").read()
        init_txt = open(INITIAL, "r", encoding="utf-8").read()
        samples_txt = open(SAMPLES, "r", encoding="utf-8").read()
        catalog_txt = open(CATALOG, "r", encoding="utf-8").read()
        patch_txt = open(PATCH, "r", encoding="utf-8").read()
        # 15 号莱塔在原版 FairyGUI 魔女资源包与 spine/人设 中均无图像（原版缺素材），
        # 单机版用原版自带 video/15莱塔毒箭蛙视频 帧裁制的补充图标与立绘随包提供
        laita_icon = os.path.join(ROOT, "game", "patch", "laita-icon.png")
        laita_portrait = os.path.join(ROOT, "game", "patch", "laita-portrait.png")
        bootstrap = (
            "window.OFFLINE_SYSDATA=" + sys_txt + ";\n"
            "window.OFFLINE_INITIAL_STATE=" + init_txt + ";\n"
            "window.OFFLINE_ACTION_SAMPLES=" + samples_txt + ";\n"
            "window.OFFLINE_ACTION_CATALOG=" + catalog_txt + ";\n"
            + patch_txt + "\n"
        )
        patched_js = bootstrap.encode("utf-8") + b"\n" + orig_js
        new_packed = gzip_compress(patched_js)
        # Cocos xxtea_encrypt: 明文先按 4 字节补零，最后 4 字节写入原始明文长度(小端 u32)
        payload = new_packed + b"\x00" * ((4 - len(new_packed) % 4) % 4)
        payload += struct.pack("<I", len(new_packed))
        new_jsc = enc(payload, KEY)
        assert dec(new_jsc, KEY)[:len(payload)] == payload, "xxtea roundtrip failed"

        with zipfile.ZipFile(OUT_APK, "w") as zout:
            for info in zin.infolist():
                name = info.filename
                if name.startswith("META-INF/") and name.upper().endswith((".SF", ".RSA", ".DSA", "MANIFEST.MF")):
                    continue
                if name == TARGET:
                    data = new_jsc
                elif name == "classes2.dex":
                    data = patch_tapsdk_dex(zin.read(name))
                    print("patched classes2.dex TapSDK init")
                else:
                    data = zin.read(name)
                zi = zipfile.ZipInfo(name, date_time=info.date_time)
                zi.compress_type = info.compress_type
                zi.external_attr = info.external_attr
                zi.create_system = info.create_system
                zout.writestr(zi, data)
            # 15 号莱塔补充图标与立绘（原版 FairyGUI 包与 spine 均缺素材），
            # 以原生资源文件随包提供，供 cc.loader.load 读取后合成 SpriteFrame / sp.SkeletonData
            if os.path.exists(laita_icon):
                zout.write(laita_icon, "assets/assets/resources/laita_icon.png", compress_type=zipfile.ZIP_STORED)
            if os.path.exists(laita_portrait):
                zout.write(laita_portrait, "assets/assets/resources/laita_portrait.png", compress_type=zipfile.ZIP_STORED)
    print("orig_jsc", len(raw), "orig_js", len(orig_js), "patched_js", len(patched_js), "new_jsc", len(new_jsc))
    print("written", OUT_APK, os.path.getsize(OUT_APK))


if __name__ == "__main__":
    main()
