"""从原版 APK 一键解密全部 Cocos .jsc 源码，并生成资源索引。

用法：
    python game/tools/decompile_all.py [原版APK路径]

输出：
    game/decompiled/.../*.js        全部 9 个解密后的 JS（L0 可读源码）
    game/data/asset-index.json      APK 内 1806 个资源的清单与分类索引
"""
import collections
import json
import os
import struct
import sys
import zipfile
import zlib

DELTA = 0x9E3779B9
MASK = 0xFFFFFFFF
KEY = b"4ca968f1-ff7e-48"

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
DEFAULT_APK = os.path.join(ROOT, "魔法祈幻界-1.2.723-com.keiwangai.mfkwg.apk")
DECOMPILED_DIR = os.path.join(ROOT, "game", "decompiled")
ASSET_INDEX = os.path.join(ROOT, "game", "data", "asset-index.json")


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


def classify(name):
    n = name.lower()
    if "/spine/" in n or n.endswith((".skel", ".atlas")):
        return "spine"
    if "/fairygui/" in n or "/ui/" in n:
        return "fairygui"
    if n.endswith(".png") or n.endswith(".jpg") or n.endswith(".webp"):
        return "image"
    if n.endswith((".mp3", ".ogg", ".wav")):
        return "audio"
    if n.endswith(".ttf") or n.endswith(".fnt"):
        return "font"
    if n.endswith(".json"):
        return "json"
    if n.endswith(".js") or n.endswith(".jsc"):
        return "script"
    return "other"


def main():
    apk = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_APK
    os.makedirs(DECOMPILED_DIR, exist_ok=True)
    js_files = []
    entries = []
    with zipfile.ZipFile(apk, "r") as z:
        for info in z.infolist():
            name = info.filename
            if name.endswith(".jsc"):
                out = dec(z.read(name), KEY)
                if out[:2] == b"\x1f\x8b":
                    out = zlib.decompressobj(16 + zlib.MAX_WBITS).decompress(out)
                dst = os.path.join(DECOMPILED_DIR, name[:-4] + ".js")
                os.makedirs(os.path.dirname(dst), exist_ok=True)
                with open(dst, "wb") as f:
                    f.write(out)
                js_files.append({"src": name, "dst": os.path.relpath(dst, ROOT).replace("\\", "/"), "bytes": len(out)})
                print("JS", len(out), os.path.relpath(dst, ROOT))
            if name.startswith("assets/"):
                entries.append({"path": name, "bytes": info.file_size, "category": classify(name)})
        cfg = json.loads(z.read("assets/assets/resources/config.json"))
    # 展开 Cocos config.json：逻辑路径 -> 类型 -> UUID -> import 文件
    types = cfg["types"]
    uuids = cfg["uuids"]
    logical = []
    for idx, item in cfg["paths"].items():
        logical_path = item[0]
        type_id = item[1]
        uuid = uuids[int(idx)] if int(idx) < len(uuids) else None
        short = uuid[:2] if uuid else ""
        logical.append({
            "path": logical_path,
            "type": types[type_id] if type_id < len(types) else str(type_id),
            "uuid": uuid,
            "import_file": ("assets/assets/resources/import/%s/%s.json" % (short, uuid[2:])) if uuid else None,
        })
    cats = collections.Counter(e["category"] for e in entries)
    spine = sorted(set("/".join(a["path"].split("/")[:3]) for a in logical if a["path"].startswith("spine/人设/")))
    type_counts = collections.Counter(a["type"] for a in logical)
    index = {
        "source_apk": os.path.basename(apk),
        "xxtea_key": KEY.decode(),
        "decompiled_js": js_files,
        "asset_count": len(entries),
        "categories": dict(cats),
        "logical_asset_count": len(logical),
        "logical_types": dict(type_counts),
        "spine_character_dirs": spine,
        "logical_assets": logical,
        "assets": entries,
    }
    with open(ASSET_INDEX, "w", encoding="utf-8") as f:
        json.dump(index, f, ensure_ascii=False, indent=1)
    print("asset index:", len(entries), "entries,", len(logical), "logical assets,", len(spine), "spine character dirs")
    print("written", os.path.relpath(ASSET_INDEX, ROOT))


if __name__ == "__main__":
    main()
