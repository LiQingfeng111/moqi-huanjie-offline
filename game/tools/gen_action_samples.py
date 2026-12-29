#!/usr/bin/env python3
"""从原服真源响应（严格 server/action 匹配的影子探测 + 原始探测）生成 L0 响应模板库。

用法: python game/tools/gen_action_samples.py
输出: game/data/action-samples.json
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
RAW_DIR = ROOT / ".local/probe"
SHADOW = ROOT / ".local/verify/shadow-probe.json"
SCHEMAS = ROOT / "game/data/action-schemas.json"
OUT = ROOT / "game/data/action-samples.json"

COMMON = {
    "action", "code", "server", "st", "request", "gdata",
    "task_list", "branch_list", "activity_list", "奖励", "扣减",
    "red_point", "mail_list", "friend_list", "friend_apply_list",
    "new_chat_list", "new_guild_chat", "msg", "_ERR", "_pushes",
}


def scrub(obj):
    """脱敏测试账号 ID / 账号名 / 长文本时间字段。"""
    if isinstance(obj, dict):
        return {k: scrub(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [scrub(v) for v in obj]
    if isinstance(obj, str):
        obj = re.sub(r"(probe|shadow|cmp)_\d{8}", "offline_player", obj)
        obj = re.sub(r"\b1105009\d{2}\b", "110500947", obj)
        return obj
    return obj


def score(raw, priority=0):
    """响应优先级：code0 > 业务字段数多 > 严格匹配 > 体积小。"""
    code = raw.get("code")
    extra = len(set(raw.keys()) - COMMON)
    return (1 if code == 0 else 0, extra, priority, -len(str(raw)))


def main():
    schemas = json.loads(SCHEMAS.read_text(encoding="utf-8"))["results"]
    cands = {}

    # 1) 严格按 server/action 匹配的影子玩家真源
    if SHADOW.exists():
        sh = json.loads(SHADOW.read_text(encoding="utf-8"))
        for step in sh.get("steps", []):
            resp = step.get("resp")
            if not isinstance(resp, dict) or "_ERR" in resp:
                continue
            key = step["server"] + "." + step["action"]
            cands.setdefault(key, []).append((score(resp, 2), resp))

    # 2) 原始逐项探测作为补充
    for f in sorted(RAW_DIR.glob("*.json")):
        if f.name.startswith("round_"):
            continue
        key = f.stem.replace("__", ".")
        if not re.match(r"^[A-Za-z]+\.[A-Za-z0-9_]+$", key):
            continue
        try:
            raw = json.loads(f.read_text(encoding="utf-8"))
        except Exception:
            continue
        if not isinstance(raw, dict) or "_ERR" in raw:
            continue
        cands.setdefault(key, []).append((score(raw, 1), raw))

    out = {"source": "原服严格匹配影子探测 + .local/probe/*.json", "actions": {}}
    for key in sorted(set(schemas) | set(cands)):
        items = sorted(cands.get(key, []), key=lambda x: x[0], reverse=True)
        if not items:
            out["actions"][key] = {"code": None, "msg": None}
            continue
        raw = items[0][1]
        entry = {"code": raw.get("code"), "msg": raw.get("msg")}
        # 合并所有 code0 响应的业务字段，保留最完整真源结构
        extra = {}
        for sc, item in items:
            if item.get("code") != 0:
                continue
            for k, v in item.items():
                if k not in COMMON and k not in extra:
                    extra[k] = scrub(v)
        if extra:
            entry["extra"] = extra
        out["actions"][key] = entry

    OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print("actions", len(out["actions"]),
          "code0", sum(1 for v in out["actions"].values() if v["code"] == 0),
          "with_extra", sum(1 for v in out["actions"].values() if v.get("extra")),
          "bytes", OUT.stat().st_size, "written", OUT)


if __name__ == "__main__":
    main()
