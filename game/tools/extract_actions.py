#!/usr/bin/env python3
"""从解密后的 index.js 静态提取全部 wsSend 请求与 bindMessage 监听，生成 L0 动作目录。

用法: python game/tools/extract_actions.py
输出: game/data/action-catalog.json
"""
import json
import re
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / ".local/decompile/js/assets/assets/main/index.js"
OUT = ROOT / "game/data/action-catalog.json"


def split_modules(src):
    """按 Cocos cc._RF.push 模块边界切分，返回 [(module_name, text)]。"""
    marks = list(re.finditer(r'cc\._RF\.push\([^,]+,\s*"[^"]+",\s*"([^"]+)"\)', src))
    if not marks:
        return [("ALL", src)]
    out = []
    for idx, m in enumerate(marks):
        start = m.end()
        end = marks[idx + 1].start() if idx + 1 < len(marks) else len(src)
        out.append((m.group(1), src[start:end]))
    return out


def extract_obj_keys(text, start):
    """从 text[start:] 处的一个 JS 对象字面量中提取顶层键名。"""
    if start >= len(text) or text[start] != "{":
        return []
    depth = 0
    in_str = None
    escape = False
    keys = []
    i = start
    while i < len(text):
        ch = text[i]
        if in_str:
            if escape:
                escape = False
            elif ch == "\\":
                escape = True
            elif ch == in_str:
                in_str = None
        else:
            if ch in "\"'":
                in_str = ch
            elif ch == "{":
                depth += 1
            elif ch == "}":
                depth -= 1
                if depth == 0:
                    return keys
            elif ch == "," and depth == 1:
                pass
            elif depth == 1 and (ch.isalnum() or ch in "_$"):
                j = i
                while j < len(text) and (text[j].isalnum() or text[j] in "_$"):
                    j += 1
                word = text[i:j]
                if j < len(text) and text[j] == ":":
                    if word not in keys:
                        keys.append(word)
                i = j - 1
        i += 1
    return keys


def main():
    lines = SRC.read_text(encoding="utf-8").splitlines(keepends=True)
    line_offsets = []
    pos = 0
    for ln in lines:
        line_offsets.append(pos)
        pos += len(ln)

    def line_of(offset):
        lo, hi = 0, len(line_offsets) - 1
        while lo < hi:
            mid = (lo + hi + 1) // 2
            if line_offsets[mid] <= offset:
                lo = mid
            else:
                hi = mid - 1
        return lo + 1

    src = "".join(lines)
    sends = []
    binds = []

    for mod, text in split_modules(src):
        base = src.find(text) if text else 0
        srv_m = re.search(r'\b(?:this|e)\.SERVER\s*=\s*"([^"]+)"', text)
        srv = srv_m.group(1) if srv_m else None

        for m in re.finditer(r'\.wsSend\(\s*(?:this|e)\.SERVER\s*,\s*"([^"]+)"\s*(?:,\s*(\{))?', text):
            action = m.group(1)
            keys = extract_obj_keys(text, m.start(2)) if m.group(2) else []
            sends.append({
                "server": srv,
                "action": action,
                "module": mod,
                "line": line_of(base + m.start()),
                "data_keys": keys,
            })

    for m in re.finditer(r'bindMessage\(\s*"([^"]+)"\s*,\s*"([^"]+)"', src):
        binds.append({
            "server": m.group(1),
            "action": m.group(2),
            "line": line_of(m.start()),
        })

    # 汇总唯一 (server, action)
    cat = defaultdict(lambda: {"keys": set(), "modules": set(), "lines": [], "listened": False, "sent": False})
    for b in binds:
        e = cat[(b["server"], b["action"])]
        e["listened"] = True
        e["lines"].append("B" + str(b["line"]))
    for s in sends:
        e = cat[(s["server"], s["action"])]
        e["sent"] = True
        e["keys"].update(s["data_keys"])
        e["modules"].add(s["module"])
        e["lines"].append("S" + str(s["line"]))

    items = []
    for (srv, act), e in sorted(cat.items()):
        items.append({
            "server": srv,
            "action": act,
            "sent": e["sent"],
            "listened": e["listened"],
            "data_keys": sorted(e["keys"]),
            "modules": sorted(e["modules"]),
            "lines": e["lines"],
        })

    out = {
        "source": str(SRC.relative_to(ROOT)).replace("\\", "/"),
        "wsSend_calls": len(sends),
        "bindMessage_calls": len(binds),
        "unique_pairs": len(items),
        "servers": sorted({i["server"] for i in items if i["server"]}),
        "actions": items,
    }
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print("wsSend", len(sends), "bindMessage", len(binds), "unique", len(items),
          "sent", sum(1 for i in items if i["sent"]),
          "listened", sum(1 for i in items if i["listened"]))
    print("servers", out["servers"])
    print("written", OUT)


if __name__ == "__main__":
    main()
