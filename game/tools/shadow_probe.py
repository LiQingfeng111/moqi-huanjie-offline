#!/usr/bin/env python3
"""L1 原服影子玩家：按真实游戏顺序驱动全部 190 个 action，记录每步真源响应与 gdata。

不接触任何真实用户账号，不修改对照模拟器；仅向官方测试服发送独立随机账号请求。
"""
import asyncio
import json
import random
import sys
import time
from pathlib import Path

import websockets

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "game/tools"))
from probe_server import rpc, build_data, sign, decode_msg, WS_URL  # noqa: E402


async def rpc_strict(ws, server, action, data, timeout=5.0):
    """按 server/action 校验响应，跳过服务端主动推送的消息，避免错位。"""
    import asyncio
    req = {"server": server, "action": action, "data": data,
           "sign": sign(data, server, action)}
    await ws.send(json.dumps(req, ensure_ascii=False))
    pushes = []
    deadline = time.monotonic() + timeout * 3
    while time.monotonic() < deadline:
        try:
            raw = await asyncio.wait_for(ws.recv(), timeout=timeout)
        except asyncio.TimeoutError:
            return {"_ERR": "timeout", "_pushes": pushes}
        resp = decode_msg(raw)
        if not isinstance(resp, dict):
            return {"_ERR": "bad_response", "_pushes": pushes}
        if resp.get("server") == server and resp.get("action") == action:
            if pushes:
                resp["_pushes"] = pushes
            return resp
        pushes.append(resp)
    return {"_ERR": "timeout", "_pushes": pushes}

CATALOG = ROOT / "game/data/action-catalog.json"
INITIAL = ROOT / "game/data/initial-state.json"
SYSDATA = ROOT / "game/data/sysdata.json"
OUT = ROOT / ".local/verify/shadow-probe.json"


def pools(gdata, sysdata):
    def col(table, field):
        return [str(r[field]) for r in (sysdata.get(table) or []) if field in r]
    heroes = [str(h.get("英雄id") or h.get("id")) for h in (gdata.get("英雄") or [])]
    heroes += [str(x) for x in (gdata.get("已拥有英雄") or [])]
    heroes = list(dict.fromkeys([h for h in heroes if h.isdigit()]))
    items = [str(it.get("id")) for it in (gdata.get("背包") or []) if it.get("id") not in ("3", "4")]
    buildings = [str(k) for k in (gdata.get("建筑") or {}).keys()]
    mails = [str(m.get("id")) for m in (gdata.get("mail_list") or []) if m.get("id")]
    return {
        "hero": heroes or ["1"],
        "item": items or ["1"],
        "building": buildings or ["舍间"],
        "gate": col("data_关卡", "id") or ["2"],
        "area": col("data_放置_地区", "name") or col("data_巡逻_地区", "name") or ["舍间"],
        "maze": col("data_迷宫_地区", "area") or col("data_迷宫_地区", "name") or ["迷宫1"],
        "mail": mails or ["1"],
        "friend": ["110500947"],
        "task": ["1"],
        "key": col("data_账号_全局奖励", "key") or ["daily"],
    }


async def main():
    cat = json.loads(CATALOG.read_text(encoding="utf-8"))
    init = json.loads(INITIAL.read_text(encoding="utf-8"))
    sysdata = json.loads(SYSDATA.read_text(encoding="utf-8"))
    gdata = init["gdata"]
    acct = "shadow_" + str(random.randint(10000000, 99999999))
    steps = []
    seq = [a for a in cat["actions"] if a["sent"] and a["server"]]

    async with websockets.connect(WS_URL, ping_interval=None, open_timeout=10) as ws:
        idx = await rpc(ws, "Index", "index", {"pf": "beta"}, 10)
        reg = await rpc(ws, "Player", "reg", {"account": acct, "pwd": "123456"}, 10)
        lg = await rpc(ws, "Player", "login", {"account": acct, "pwd": "123456"}, 10)
        sid = 1
        if isinstance(lg, dict) and lg.get("serverlist"):
            sid = lg["serverlist"][0].get("id", 1)
        ent = await rpc(ws, "Player", "entergame", {"account": acct, "server_id": sid}, 10)
        if isinstance(ent, dict) and ent.get("gdata"):
            gdata = ent["gdata"]
        print("INIT", idx.get("code"), reg.get("code"), lg.get("code"), ent.get("code"),
              "pid", gdata.get("资料", {}).get("id"), flush=True)

        # 真实开局预热：命名 -> 主线状态 -> 抽卡 -> 签到 -> 关卡 -> 队伍
        warmup = [
            ("Player", "rename", {"name": "影子院长"}),
            ("Player", "setNewPlayerStatus", {"index": 1}),
            ("Game", "storyReward", {"name": "序章第一部分"}),
            ("Activity", "Sign", {}),
            ("Game", "coinDraw", {"times": 10}),
            ("Game", "diamondDraw", {"times": 10}),
            ("Task", "getMainLineList", {}),
            ("Task", "getRewardTaskList", {}),
            ("Team", "getTeam", {}),
            ("Gate", "enter", {"gate_id": 2}),
            ("Gate", "win", {"death": 0, "gate_id": 2, "mvp": 1, "sec": 60, "star": 3, "survival": 3, "task": 0, "team_no": 1}),
        ]
        for srv, act, data in warmup:
            d = dict(data)
            d["player_id"] = gdata.get("资料", {}).get("id", 0)
            d["pf"] = "beta"
            r = await rpc_strict(ws, srv, act, d, 6.0)
            if isinstance(r, dict) and r.get("gdata"):
                gdata = r["gdata"]
            print("WARMUP", srv, act, r.get("code") if isinstance(r, dict) else r, flush=True)
            steps.append({"server": srv, "action": act, "data": d, "resp": r})

        for n, item in enumerate(seq, 1):
            srv, act = item["server"], item["action"]
            p = pools(gdata, sysdata)
            d = build_data(item["data_keys"], srv, gdata, p)
            r = await rpc_strict(ws, srv, act, d, 5.0)
            if isinstance(r, dict) and r.get("gdata"):
                gdata = r["gdata"]
            steps.append({"server": srv, "action": act, "data": d, "resp": r})
            if n % 40 == 0 or n == len(seq):
                ok = sum(1 for s in steps if isinstance(s["resp"], dict) and s["resp"].get("code") == 0)
                print(f"[{n}/{len(seq)}] total_code0={ok}", flush=True)

    OUT.write_text(json.dumps({
        "account": acct, "ts": int(time.time()), "steps": steps,
        "final_gdata": gdata,
    }, ensure_ascii=False), encoding="utf-8")
    print("WROTE", OUT, "steps", len(steps), flush=True)


if __name__ == "__main__":
    asyncio.run(main())
