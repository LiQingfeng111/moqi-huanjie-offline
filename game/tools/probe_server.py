#!/usr/bin/env python3
"""向原服逐项探测 action-catalog.json 中的真实响应，沉淀为 L0 真源。

仅使用独立随机测试账号，不接触用户账号，也不修改对照模拟器。
用法:
  python game/tools/probe_server.py --limit 30
  python game/tools/probe_server.py --all
"""
import argparse
import asyncio
import base64
import hashlib
import json
import random
import re
import time
import zlib
from pathlib import Path

import websockets

ROOT = Path(__file__).resolve().parents[2]
CATALOG = ROOT / "game/data/action-catalog.json"
INITIAL = ROOT / "game/data/initial-state.json"
RAW_DIR = ROOT / ".local/probe"
OUT = ROOT / "game/data/action-schemas.json"
WS_URL = "ws://111.230.14.39:10001"
SIGN_KEY = "y$xQ%!8Mj(PIC1&1z_"


def sign(data, server, action):
    o = json.dumps(data, separators=(",", ":"), ensure_ascii=False).replace("\\", "")
    return hashlib.md5((o + server + action + SIGN_KEY).encode("utf-8")).hexdigest()


def decode_msg(raw):
    try:
        if isinstance(raw, bytes):
            raw = raw.decode("utf-8")
        return json.loads(zlib.decompress(base64.b64decode(raw)).decode("utf-8"))
    except Exception:
        return None


def build_pools(sysdata, gdata, raw_dir):
    """从 sysdata / 当前 gdata 收集真实 ID 池，供精细化探测使用。"""
    def col(table, field):
        return [str(r[field]) for r in (sysdata.get(table) or []) if field in r]
    heroes = [str(h.get("id")) for h in (gdata.get("英雄") or [])]
    if not heroes:
        heroes = [str(x) for x in (gdata.get("已拥有英雄") or [])]
    items = [str(it.get("id")) for it in (gdata.get("背包") or []) if it.get("id") not in ("3", "4")]
    buildings = [str(k) for k in (gdata.get("建筑") or {}).keys()]
    gates = col("data_关卡", "id")
    areas = col("data_放置_地区", "name") or col("data_巡逻_地区", "name") or ["舍间"]
    mazes = col("data_迷宫_地区", "area") or col("data_迷宫_地区", "name") or ["迷宫1"]
    mail_ids = []
    if raw_dir.exists():
        for f in raw_dir.glob("Mail__*.json"):
            try:
                r = json.loads(f.read_text(encoding="utf-8"))
                for m in (r.get("mail_list") or []):
                    if m.get("id"):
                        mail_ids.append(str(m["id"]))
            except Exception:
                pass
    return {
        "hero": heroes or ["1"],
        "item": items or ["1"],
        "building": buildings or ["舍间"],
        "gate": gates or ["2"],
        "area": areas,
        "maze": mazes,
        "mail": mail_ids or ["1"],
        "friend": ["110500947"],
        "task": ["1"],
        "key": col("data_账号_全局奖励", "key") or ["daily"],
    }


def build_data(keys, server, gdata, pools):
    """按参数名与所属 server 推断真实默认值，尽量触发服务端真实业务分支。"""
    d = {}
    hero = pools["hero"][0]
    item = pools["item"][0]
    for k in keys:
        kl = k.lower()
        if k in ("pf", "player_id"):
            continue
        if "server_id" in kl:
            d[k] = 1
        elif "account" in kl:
            d[k] = "probe"
        elif "pwd" in kl or "password" in kl or "oldpwd" in kl:
            d[k] = "123456"
        elif "idcard" in kl:
            d[k] = "11010119900101001X"
        elif "hero_list" in kl:
            d[k] = pools["hero"][:2]
        elif "bed_pos_list" in kl or "mail_ids" in kl:
            d[k] = [1]
        elif kl in ("hero1", "hero2", "hero3"):
            idx = int(kl[-1]) - 1
            d[k] = pools["hero"][idx % len(pools["hero"])]
        elif "src_hero_id" in kl:
            d[k] = hero
        elif "dst_hero_id" in kl:
            d[k] = pools["hero"][1 % len(pools["hero"])]
        elif "hero_id" in kl or "challenger" in kl or "target_player_id" in kl or "opponent_id" in kl:
            d[k] = hero
        elif "defender" in kl or "member_player_id" in kl or "friend_id" in kl or "inviter_id" in kl or "apply_id" in kl:
            d[k] = pools["friend"][0]
        elif "item_id" in kl or "goods_id" in kl:
            d[k] = item
        elif "mail_id" in kl:
            d[k] = pools["mail"][0]
        elif "guild_id" in kl:
            d[k] = 1
        elif "gate_id" in kl:
            d[k] = pools["gate"][0]
        elif "area_name" in kl:
            d[k] = pools["area"][0]
        elif kl == "area":
            d[k] = pools["maze"][0]
        elif "name" in kl:
            if server == "Building":
                d[k] = pools["building"][0]
            elif server == "Hero":
                d[k] = hero
            else:
                d[k] = "离线单机"
        elif "content" in kl:
            d[k] = "hello"
        elif "declaration" in kl:
            d[k] = "离线公会"
        elif "validate" in kl:
            d[k] = "1234"
        elif "code" in kl:
            d[k] = "123456"
        elif "intro" in kl or "step" in kl:
            d[k] = "1"
        elif "key" in kl:
            d[k] = pools["key"][0]
        elif "type" in kl or "index" in kl or "pos" in kl or "slot" in kl or "bed_pos" in kl or "team_no" in kl or "no" in kl or "item_type" in kl or "item_index" in kl or "result" in kl or "gate_type" in kl:
            d[k] = 1
        elif "times" in kl or "count" in kl or "num" in kl or "page" in kl or "limit_level" in kl or "star" in kl or "sec" in kl:
            d[k] = 1
        elif "death" in kl or "survival" in kl or "mvp" in kl or "task" in kl:
            d[k] = hero if "mvp" in kl else 0
        elif "slots" in kl or "hero_ids" in kl or "list" in kl:
            d[k] = []
        else:
            d[k] = 1
    d["player_id"] = gdata.get("资料", {}).get("id", 0)
    d["pf"] = "beta"
    return d


async def rpc(ws, server, action, data, timeout=5.0):
    req = {"server": server, "action": action, "data": data, "sign": sign(data, server, action)}
    await ws.send(json.dumps(req, ensure_ascii=False))
    try:
        raw = await asyncio.wait_for(ws.recv(), timeout=timeout)
        return decode_msg(raw)
    except asyncio.TimeoutError:
        return {"_ERR": "timeout"}


def summarize(obj, depth=0):
    """提取响应结构骨架，不保留大数组全文。"""
    if isinstance(obj, dict):
        return {k: summarize(v, depth + 1) for k, v in obj.items()}
    if isinstance(obj, list):
        return [summarize(obj[0], depth + 1)] if obj else []
    if isinstance(obj, str):
        return "<str>" if len(obj) > 40 else obj
    return obj


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--all", action="store_true")
    ap.add_argument("--limit", type=int, default=0)
    ap.add_argument("--server", default="")
    ap.add_argument("--account", default="")
    ap.add_argument("--warmup", action="store_true", help="先执行解锁操作（抽卡/签到/命名/关卡）再探测")
    ap.add_argument("--merge", action="store_true", help="与已有 action-schemas.json 合并，保留更优响应")
    args = ap.parse_args()

    cat = json.loads(CATALOG.read_text(encoding="utf-8"))
    init = json.loads(INITIAL.read_text(encoding="utf-8"))
    sysdata = json.loads((ROOT / "game/data/sysdata.json").read_text(encoding="utf-8"))
    gdata = init["gdata"]
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    previous = {}
    if args.merge and OUT.exists():
        (RAW_DIR / "round_previous.json").write_text(OUT.read_text(encoding="utf-8"), encoding="utf-8")
        previous = json.loads(OUT.read_text(encoding="utf-8")).get("results", {})

    items = [a for a in cat["actions"] if a["sent"] and a["server"]]
    if args.server:
        items = [a for a in items if a["server"] == args.server]
    if not args.all and args.limit:
        items = items[:args.limit]

    acct = args.account or ("probe_" + str(random.randint(10000000, 99999999)))
    pwd = "123456"

    async with websockets.connect(WS_URL, ping_interval=None, open_timeout=10) as ws:
        idx = await rpc(ws, "Index", "index", {"pf": "beta"}, 10)
        print("INDEX", idx.get("code") if isinstance(idx, dict) else idx, flush=True)
        if not args.account:
            reg = await rpc(ws, "Player", "reg", {"account": acct, "pwd": pwd}, 10)
            print("REG", str(reg)[:160], flush=True)
        login = await rpc(ws, "Player", "login", {"account": acct, "pwd": pwd}, 10)
        print("LOGIN", str(login)[:200], flush=True)
        sid = 1
        if isinstance(login, dict) and isinstance(login.get("serverlist"), list) and login["serverlist"]:
            sid = login["serverlist"][0].get("id", 1)
        ent = await rpc(ws, "Player", "entergame", {"account": acct, "server_id": sid}, 10)
        if isinstance(ent, dict) and ent.get("gdata"):
            gdata = ent["gdata"]
        print("ENTERGAME", ent.get("code") if isinstance(ent, dict) else ent,
              "player_id", gdata.get("资料", {}).get("id"), "total", len(items), flush=True)

        if args.warmup:
            pools = build_pools(sysdata, gdata, RAW_DIR)
            warmups = [
                ("Game", "coinDraw", build_data(["times"], "Game", gdata, pools)),
                ("Game", "storyReward", build_data(["name"], "Game", gdata, pools)),
                ("Activity", "Sign", {}),
                ("Player", "rename", {"name": "离线院长"}),
                ("Player", "setNewPlayerStatus", {"index": 1}),
                ("Gate", "win", build_data(["death", "gate_id", "mvp", "sec", "star", "survival", "task", "team_no"], "Gate", gdata, pools)),
            ]
            for srv, act, d in warmups:
                r = await rpc(ws, srv, act, d, 5.0)
                if isinstance(r, dict) and r.get("gdata"):
                    gdata = r["gdata"]
                print("WARMUP", srv, act, r.get("code") if isinstance(r, dict) else r, flush=True)
                pools = build_pools(sysdata, gdata, RAW_DIR)

        results = dict(previous)
        for n, item in enumerate(items, 1):
            srv, act = item["server"], item["action"]
            pools = build_pools(sysdata, gdata, RAW_DIR)
            data = build_data(item["data_keys"], srv, gdata, pools)
            resp = await rpc(ws, srv, act, data, 4.0)
            key = srv + "." + act
            if isinstance(resp, dict):
                code = resp.get("code")
                keys = sorted(resp.keys())
                msg = resp.get("msg")
                if resp.get("gdata"):
                    gdata = resp["gdata"]
                (RAW_DIR / (key.replace(".", "__") + ".json")).write_text(
                    json.dumps(resp, ensure_ascii=False), encoding="utf-8")
                cur = {
                    "server": srv, "action": act,
                    "request_keys": item["data_keys"],
                    "sample_request": data,
                    "code": code, "msg": msg,
                    "response_keys": keys,
                    "schema": summarize(resp),
                }
                old = results.get(key)
                # 合并时保留 code0 且字段更全的一次
                if old and old.get("code") == 0 and (code != 0 or len(old.get("response_keys", [])) >= len(keys)):
                    continue
                results[key] = cur
            elif key not in results:
                results[key] = {"server": srv, "action": act, "raw": str(resp)[:200]}
            if n % 40 == 0 or n == len(items):
                ok = sum(1 for v in results.values() if v.get("code") == 0)
                print(f"[{n}/{len(items)}] code0={ok}", flush=True)

    OUT.write_text(json.dumps({
        "account": acct,
        "ts": int(time.time()),
        "total": len(results),
        "code0": sum(1 for v in results.values() if v.get("code") == 0),
        "results": results,
    }, ensure_ascii=False, indent=1), encoding="utf-8")
    print("written", OUT, flush=True)


if __name__ == "__main__":
    asyncio.run(main())
