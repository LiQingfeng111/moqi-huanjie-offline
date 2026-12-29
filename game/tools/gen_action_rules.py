#!/usr/bin/env python3
"""把原服探测结果压缩为离线服务端可直接消费的 L0 规则表。

用法: python game/tools/gen_action_rules.py
输出: game/data/action-rules.json
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SCHEMAS = ROOT / "game/data/action-schemas.json"
OUT = ROOT / "game/data/action-rules.json"

# 公共响应字段：每次成功响应都可按最新 gdata 计算，不需要逐 action 固化
COMMON = {
    "action", "code", "server", "st", "request", "gdata",
    "task_list", "branch_list", "activity_list", "奖励", "扣减",
    "red_point", "mail_list", "friend_list", "friend_apply_list",
    "new_chat_list", "new_guild_chat", "msg",
}


def main():
    d = json.loads(SCHEMAS.read_text(encoding="utf-8"))
    rules = {}
    for key, r in d["results"].items():
        if r.get("code") is None:
            continue
        extra = sorted(set(r.get("response_keys", [])) - COMMON)
        rules[key] = {
            "code": r.get("code"),
            "msg": r.get("msg"),
            "request_keys": r.get("request_keys", []),
            "extra_keys": extra,
            "sample_request": r.get("sample_request", {}),
        }
    out = {
        "source": "原服探测 action-schemas.json",
        "account": d.get("account"),
        "total": len(rules),
        "code0": sum(1 for v in rules.values() if v["code"] == 0),
        "rules": rules,
    }
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print("rules", len(rules), "code0", out["code0"], "written", OUT)


if __name__ == "__main__":
    main()
