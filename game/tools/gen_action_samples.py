#!/usr/bin/env python3
"""从原服探测原始响应中提取每个 action 的真实业务字段样本，生成 L0 响应模板库。

用法: python game/tools/gen_action_samples.py
输出: game/data/action-samples.json
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
RAW_DIR = ROOT / ".local/probe"
SCHEMAS = ROOT / "game/data/action-schemas.json"
OUT = ROOT / "game/data/action-samples.json"

COMMON = {
    "action", "code", "server", "st", "request", "gdata",
    "task_list", "branch_list", "activity_list", "奖励", "扣减",
    "red_point", "mail_list", "friend_list", "friend_apply_list",
    "new_chat_list", "new_guild_chat", "msg", "_ERR",
}


def scrub(obj):
    """脱敏测试账号 ID / 账号名 / 长文本时间字段。"""
    if isinstance(obj, dict):
        return {k: scrub(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [scrub(v) for v in obj]
    if isinstance(obj, str):
        obj = re.sub(r"probe_\d{8}", "offline_player", obj)
        obj = re.sub(r"\b1105009\d{2}\b", "110500947", obj)
        return obj
    return obj


def score(raw, schema_entry):
    """响应优先级：code0 优先，其次业务字段数多者优先。"""
    code = raw.get("code")
    extra = len(set(raw.keys()) - COMMON)
    return (1 if code == 0 else 0, extra, -len(str(raw)))


def main():
    schemas = json.loads(SCHEMAS.read_text(encoding="utf-8"))["results"]
    files = sorted(RAW_DIR.glob("*.json"))
    best = {}
    for f in files:
        if f.name.startswith("round_"):
            continue
        key = f.stem.replace("__", ".")
        if not re.match(r"^[A-Za-z]+\.[A-Za-z0-9_]+$", key):
            continue
        try:
            raw = json.loads(f.read_text(encoding="utf-8"))
        except Exception:
            continue
        if not isinstance(raw, dict):
            continue
        sc = score(raw, schemas.get(key, {}))
        if key not in best or sc > best[key][0]:
            best[key] = (sc, raw)

    out = {"source": "原服探测 .local/probe/*.json（190 个 wsSend）", "actions": {}}
    for key, (sc, raw) in sorted(best.items()):
        entry = {"code": raw.get("code"), "msg": raw.get("msg")}
        extra = {k: scrub(v) for k, v in raw.items() if k not in COMMON}
        if extra:
            entry["extra"] = extra
        out["actions"][key] = entry

    OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print("actions", len(out["actions"]),
          "code0", sum(1 for v in out["actions"].values() if v["code"] == 0),
          "bytes", OUT.stat().st_size, "written", OUT)


if __name__ == "__main__":
    main()
