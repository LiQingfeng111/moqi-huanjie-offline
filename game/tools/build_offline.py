"""将离线服务端补丁与单一数值真源注入原版 APK（保持 Cocos XXTEA+gzip 格式）"""
import gzip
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


def main():
    os.makedirs(os.path.dirname(OUT_APK), exist_ok=True)
    with zipfile.ZipFile(SRC_APK, "r") as zin:
        raw = zin.read(TARGET)
        packed = dec(raw, KEY)
        assert packed[:2] == b"\x1f\x8b", "unexpected jsc payload"
        orig_js = zlib.decompressobj(16 + zlib.MAX_WBITS).decompress(packed)

        sys_txt = open(SYSDATA, "r", encoding="utf-8").read()
        init_txt = open(INITIAL, "r", encoding="utf-8").read()
        patch_txt = open(PATCH, "r", encoding="utf-8").read()
        bootstrap = (
            "window.OFFLINE_SYSDATA=" + sys_txt + ";\n"
            "window.OFFLINE_INITIAL_STATE=" + init_txt + ";\n"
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
                data = new_jsc if name == TARGET else zin.read(name)
                zi = zipfile.ZipInfo(name, date_time=info.date_time)
                zi.compress_type = info.compress_type
                zi.external_attr = info.external_attr
                zi.create_system = info.create_system
                zout.writestr(zi, data)
    print("orig_jsc", len(raw), "orig_js", len(orig_js), "patched_js", len(patched_js), "new_jsc", len(new_jsc))
    print("written", OUT_APK, os.path.getsize(OUT_APK))


if __name__ == "__main__":
    main()
