#!/usr/bin/env python3
"""浏览器远程试玩台：把本地 Android 测试机的实时画面与触控映射到网页。

用途：用户打开 http://127.0.0.1:8765 即可在浏览器里直接点着玩离线版，
游戏本体仍运行在隔离的 emulator-5556 上，不改动 APK 与对照机。

仅绑定 127.0.0.1，命令白名单，不接受任意 shell。
"""
from __future__ import annotations

import hashlib
import io
import json
import os
import shutil
import subprocess
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[2]


def _find_adb() -> str:
    candidates = [
        os.environ.get("ADB"),
        shutil.which("adb"),
        os.path.expanduser("~/AppData/Local/Android/Sdk/platform-tools/adb.exe"),
        "/usr/bin/adb",
        "/opt/homebrew/bin/adb",
    ]
    for c in candidates:
        if c and Path(c).exists():
            return c
    return "adb"


def _find_emulator() -> str:
    sdk = (os.environ.get("ANDROID_HOME") or os.environ.get("ANDROID_SDK_ROOT")
           or os.path.expanduser("~/AppData/Local/Android/Sdk"))
    for c in (str(Path(sdk) / "emulator" / "emulator.exe"), shutil.which("emulator")):
        if c and Path(c).exists():
            return c
    return "emulator"


ADB = _find_adb()
EMULATOR = os.environ.get("PLAYTEST_EMULATOR") or _find_emulator()
AVD = os.environ.get("PLAYTEST_AVD", "avd30test")
AUTO_START = os.environ.get("PLAYTEST_AUTOSTART_EMULATOR", "1") != "0"
APK = Path(os.environ.get("PLAYTEST_APK") or (ROOT / ".local" / "build" / "mfkwg-offline.apk"))
SERIAL = os.environ.get("PLAYTEST_SERIAL", "emulator-5556")
HOST = "127.0.0.1"
PORT = int(os.environ.get("PLAYTEST_PORT", "8765"))
LOGICAL_W, LOGICAL_H = 640, 960

try:
    from PIL import Image
except ImportError:
    Image = None


def adb(*args: str, timeout: int = 30, binary: bool = False):
    env = dict(os.environ, MSYS_NO_PATHCONV="1")
    cmd = [ADB, "-s", SERIAL, *args]
    try:
        p = subprocess.run(cmd, env=env, stdout=subprocess.PIPE,
                           stderr=subprocess.PIPE, timeout=timeout)
    except Exception as exc:
        return None if binary else f"adb 调用失败: {exc}"
    if binary:
        return p.stdout if p.returncode == 0 else None
    out = p.stdout.decode("utf-8", "replace").strip()
    err = p.stderr.decode("utf-8", "replace").strip()
    return out if p.returncode == 0 else (err or out or f"exit {p.returncode}")


class FrameGrabber(threading.Thread):
    """后台以固定频率抓帧，供 MJPEG 流与单帧接口复用。"""
    daemon = True

    def __init__(self):
        super().__init__()
        self.frame = b""
        self.stamp = 0.0
        self.lock = threading.Lock()
        self.device_w, self.device_h = LOGICAL_W, LOGICAL_H
        self.running = True

    def refresh_size(self):
        out = adb("shell", "wm", "size")
        if isinstance(out, str) and "x" in out:
            try:
                part = out.split("override size:")[-1].strip().split()[-1]
                w, h = part.lower().split("x")
                self.device_w, self.device_h = int(w), int(h)
            except Exception:
                pass

    def capture(self) -> bytes:
        raw = adb("exec-out", "screencap", "-p", timeout=15, binary=True)
        if not raw:
            return b""
        raw = raw.lstrip(b"\r\n")
        if Image is None:
            return raw
        try:
            im = Image.open(io.BytesIO(raw)).convert("RGB")
            self.device_w, self.device_h = im.size
            if im.width > LOGICAL_W:
                im = im.resize((LOGICAL_W, round(im.height * LOGICAL_W / im.width)),
                               Image.Resampling.LANCZOS)
            buf = io.BytesIO()
            im.save(buf, format="JPEG", quality=78, optimize=True)
            return buf.getvalue()
        except Exception:
            return b""

    def run(self):
        while self.running:
            jpg = self.capture()
            if jpg:
                with self.lock:
                    self.frame, self.stamp = jpg, time.time()
            time.sleep(0.22)


GRABBER = FrameGrabber()


def scale_xy(x, y):
    x = max(0, min(LOGICAL_W, float(x)))
    y = max(0, min(LOGICAL_H, float(y)))
    return (round(x * GRABBER.device_w / LOGICAL_W),
            round(y * GRABBER.device_h / LOGICAL_H))


def do_input(payload: dict) -> str:
    act = payload.get("action", "tap")
    if act == "tap":
        x, y = scale_xy(payload.get("x", 0), payload.get("y", 0))
        return str(adb("shell", "input", "tap", str(x), str(y)))
    if act == "swipe":
        x1, y1 = scale_xy(payload.get("x", 0), payload.get("y", 0))
        x2, y2 = scale_xy(payload.get("x2", 0), payload.get("y2", 0))
        dur = max(50, min(3000, int(payload.get("duration", 300))))
        return str(adb("shell", "input", "swipe", str(x1), str(y1), str(x2), str(y2), str(dur)))
    if act == "key":
        code = int(payload.get("keycode", 4))
        if code not in (3, 4, 24, 25, 66, 67, 111):
            return "非法 keycode"
        return str(adb("shell", "input", "keyevent", str(code)))
    if act == "text":
        txt = str(payload.get("text", ""))[:64]
        if any(c in txt for c in "\r\n;&|`$"):
            return "非法文本"
        return str(adb("shell", "input", "text", txt))
    return "未知 action"


def device_online() -> bool:
    try:
        p = subprocess.run([ADB, "devices"], stdout=subprocess.PIPE,
                           stderr=subprocess.PIPE, timeout=10)
        return any(line.startswith(SERIAL + "\tdevice")
                   for line in p.stdout.decode("utf-8", "replace").splitlines())
    except Exception:
        return False


_EM_LOCK = threading.Lock()
_LAST_START = 0.0


def ensure_emulator() -> bool:
    """隔离测试机离线时以独立进程重新拉起，避免宿主回收 shell 任务导致试玩中断。"""
    global _LAST_START
    if not AUTO_START or not SERIAL.startswith("emulator-"):
        return device_online()
    if device_online():
        return True
    with _EM_LOCK:
        if device_online():
            return True
        now = time.time()
        if now - _LAST_START < 90:
            return False
        _LAST_START = now
        port = SERIAL.split("-", 1)[1]
        cmd = [EMULATOR, "-avd", AVD, "-port", port, "-no-snapshot-load"]
        flags = (getattr(subprocess, "DETACHED_PROCESS", 0)
                 | getattr(subprocess, "CREATE_NEW_PROCESS_GROUP", 0))
        try:
            subprocess.Popen(cmd, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL,
                             stderr=subprocess.DEVNULL, creationflags=flags, close_fds=True)
            print(f"已自动拉起隔离测试机 {SERIAL} ({AVD})")
        except Exception as exc:
            print("自动拉起模拟器失败:", exc)
            return False
    return False


def wait_device(timeout: int = 150) -> bool:
    deadline = time.time() + timeout
    while time.time() < deadline:
        if device_online():
            return True
        time.sleep(2)
    return False


def emulator_watchdog():
    while True:
        try:
            ensure_emulator()
        except Exception as exc:
            print("watchdog:", exc)
        time.sleep(15)


def do_cmd(cmd: str) -> str:
    if cmd in ("install", "launch", "restart", "reset_save"):
        ensure_emulator()
        wait_device()
    if cmd == "install":
        if not APK.exists():
            return "体验包不存在：" + str(APK)
        r = adb("install", "-r", str(APK), timeout=300)
        return str(r)
    if cmd == "launch":
        return str(adb("shell", "monkey", "-p", "com.keiwangai.mfkwg", "1", timeout=30))
    if cmd == "restart":
        adb("shell", "am", "force-stop", "com.keiwangai.mfkwg")
        return str(adb("shell", "monkey", "-p", "com.keiwangai.mfkwg", "1", timeout=30))
    if cmd == "reset_save":
        adb("shell", "am", "force-stop", "com.keiwangai.mfkwg")
        return str(adb("shell", "run-as", "com.keiwangai.mfkwg",
                       "rm", "-f", "files/mfkwg_offline_save_v1"))
    if cmd == "clear_log":
        return str(adb("logcat", "-c"))
    return "未知命令"


def status() -> dict:
    online = device_online()
    focus = adb("shell", "dumpsys", "window") if online else ""
    if isinstance(focus, str):
        focus = next((l.strip() for l in focus.splitlines() if "mCurrentFocus" in l), "")[:180]
    else:
        focus = ""
    log = adb("logcat", "-d", "-t", "600")
    errs = []
    if isinstance(log, str):
        for line in log.splitlines():
            if any(k in line for k in ("TypeError", "ReferenceError", "FATAL EXCEPTION",
                                        "ERROR:js", "Uncaught", "offline-server ERROR")):
                errs.append(line[:220])
    return {
        "serial": SERIAL,
        "online": online,
        "device_size": [GRABBER.device_w, GRABBER.device_h],
        "focus": focus,
        "frame_age": round(time.time() - GRABBER.stamp, 2),
        "apk_exists": APK.exists(),
        "apk_bytes": APK.stat().st_size if APK.exists() else 0,
        "apk_sha256": hashlib.sha256(APK.read_bytes()).hexdigest() if APK.exists() else "",
        "errors": errs[-12:],
    }


PAGE = r"""<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>魔法祈幻界 · 离线试玩台</title>
<style>
:root{--bg:#0f1118;--card:#181c27;--line:#2a3145;--txt:#e8ebf5;--mut:#9aa4bf;--acc:#8b7dff;--ok:#4ade80;--warn:#fbbf24}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--txt);font:14px/1.5 system-ui,"Microsoft YaHei",sans-serif}
header{padding:14px 20px;border-bottom:1px solid var(--line);display:flex;align-items:center;gap:14px;flex-wrap:wrap}
h1{font-size:17px;margin:0;font-weight:650} .badge{font-size:11px;padding:3px 8px;border-radius:99px;background:#262b3d;color:var(--mut)}
.badge.on{background:#143626;color:var(--ok)} .badge.off{background:#3b1f21;color:#f87171}
main{display:grid;grid-template-columns:minmax(320px,440px) 1fr;gap:18px;padding:18px;max-width:1200px;margin:0 auto}
@media(max-width:860px){main{grid-template-columns:1fr}}
.stage{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:10px;display:flex;flex-direction:column;align-items:center}
.screen{position:relative;width:100%;max-width:400px;aspect-ratio:2/3;background:#05070c;border-radius:8px;overflow:hidden;touch-action:none;cursor:crosshair;box-shadow:0 8px 30px #0006}
.screen img{width:100%;height:100%;object-fit:fill;display:block;pointer-events:none}
.hint{margin-top:10px;color:var(--mut);font-size:12px;text-align:center}
.panel{display:flex;flex-direction:column;gap:14px}
.box{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:14px}
.box h2{font-size:13px;margin:0 0 10px;color:var(--mut);letter-spacing:.04em;font-weight:600}
.btns{display:flex;flex-wrap:wrap;gap:8px}
button{background:#252b3d;color:var(--txt);border:1px solid var(--line);border-radius:8px;padding:7px 11px;font-size:12px;cursor:pointer}
button:hover{background:#313954;border-color:var(--acc)}
button.primary{background:var(--acc);border-color:var(--acc);color:#fff;font-weight:600}
button.danger{background:#3a2026;border-color:#6b2d3a}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:6px}
.kv{display:flex;justify-content:space-between;gap:10px;font-size:12px;padding:3px 0;border-bottom:1px dashed #262c3d}
.kv span:first-child{color:var(--mut)} .kv span:last-child{text-align:right;word-break:break-all}
pre{background:#0c0e15;border:1px solid var(--line);border-radius:8px;padding:10px;max-height:170px;overflow:auto;font-size:11px;color:#b7c2db;margin:0}
a{color:#a99cff} code{background:#24293a;padding:1px 5px;border-radius:4px;font-size:11px}
</style></head><body>
<header>
<h1>魔法祈幻界 · 离线试玩台</h1>
<span id="dev" class="badge">检测中…</span>
<span class="badge">浏览器点画面 = 点游戏</span>
<span class="badge">99999999 货币</span>
</header>
<main>
<div class="stage">
<div class="screen" id="screen"><img id="view" src="/stream" alt="实时画面"></div>
<div class="hint">点击 / 拖动画面即可操作游戏 · 坐标基准 640×960 · 键盘 Esc 返回</div>
</div>
<div class="panel">
<div class="box"><h2>快捷流程</h2><div class="btns">
<button class="primary" data-cmd="install">安装 / 更新体验包</button>
<button data-cmd="restart">重启游戏</button>
<button data-cmd="clear_log">清日志</button>
<button data-cmd="reset_save" class="danger">重置存档（重新开局）</button>
<button data-act="tap" data-x="320" data-y="700">继续（协议默认已勾）</button>
<button data-act="tap" data-x="170" data-y="760">切换协议勾选</button>
<button data-act="tap" data-x="465" data-y="610">beta 登录</button>
<button data-act="tap" data-x="320" data-y="790">命名确认</button>
<button data-act="tap" data-x="545" data-y="275">跳过序章</button>
<button data-act="key" data-keycode="4">返回键</button>
</div></div>
<div class="box"><h2>主界面入口（640×960）</h2><div class="grid" id="entries"></div></div>
<div class="box"><h2>运行状态</h2><div id="status"></div></div>
<div class="box"><h2>JS / 离线服务端异常</h2><pre id="errs">—</pre></div>
<div class="box"><h2>说明</h2>
游戏跑在本地隔离测试机 <code>emulator-5556</code>（原版对照机 <code>emulator-5554</code> 不受影响）。
登录账号任意，密码任意，例如 <code>123456 / 123456</code>。
更多玩法与功能对照见 <a href="https://github.com/LiQingfeng111/moqi-huanjie-offline" target="_blank">GitHub 仓库</a>。
</div>
</div></main>
<script>
const ENTRIES=[["舍间",105,920],["校园",205,920],["伙伴",320,920],["冒险",430,920],["龙车",540,920],
["任务",540,80],["宣传板",105,150],["悬赏",440,175],["充值",540,160],["邮件",540,250],
["首充",105,260],["签到",540,335],["助手",540,640],["回想",540,720]];
const entries=document.getElementById('entries');
ENTRIES.forEach(([n,x,y])=>{const b=document.createElement('button');b.textContent=`${n} (${x},${y})`;
b.onclick=()=>send({action:'tap',x,y});entries.appendChild(b)});
const view=document.getElementById('view'),screen=document.getElementById('screen');
function pos(e){const r=screen.getBoundingClientRect();
return {x:Math.round((e.clientX-r.left)/r.width*640),y:Math.round((e.clientY-r.top)/r.height*960)}}
async function send(p){const r=await fetch('/input',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(p)});
return r.text()}
let drag=null;
screen.addEventListener('pointerdown',e=>{screen.setPointerCapture(e.pointerId);drag=pos(e);drag.t=Date.now()});
screen.addEventListener('pointerup',e=>{if(!drag)return;const p=pos(e),d=Math.hypot(p.x-drag.x,p.y-drag.y);
const req=d>18?{action:'swipe',x:drag.x,y:drag.y,x2:p.x,y2:p.y,duration:Math.min(600,Math.max(80,Date.now()-drag.t))}
:{action:'tap',x:p.x,y:p.y};drag=null;send(req)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')send({action:'key',keycode:4})});
document.querySelectorAll('[data-cmd]').forEach(b=>b.onclick=async()=>{
b.disabled=true;const old=b.textContent;b.textContent='执行中…';
try{const r=await fetch('/cmd',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({cmd:b.dataset.cmd})});
b.textContent=old+' ✓';setTimeout(()=>b.textContent=old,1200);if(b.dataset.cmd==='install')setTimeout(refresh,3000)}
catch(err){b.textContent='失败'}finally{b.disabled=false}});
document.querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>{
const p={action:b.dataset.act};if(b.dataset.act==='tap'){p.x=+b.dataset.x;p.y=+b.dataset.y}
if(b.dataset.act==='key')p.keycode=+b.dataset.keycode;send(p)});
async function refresh(){try{const s=await (await fetch('/status')).json();
const dev=document.getElementById('dev');dev.textContent=s.online?`在线 ${s.serial} ${s.device_size.join('×')}`:'测试机未连接';
dev.className='badge '+(s.online?'on':'off');
const kv=[['帧龄',s.frame_age+'s'],['焦点',s.focus||'—'],['体验包',s.apk_exists?(s.apk_bytes/1048576).toFixed(1)+' MB':'不存在'],['SHA-256',(s.apk_sha256||'—').slice(0,16)+'…']];
document.getElementById('status').innerHTML=kv.map(([k,v])=>`<div class="kv"><span>${k}</span><span>${v}</span></div>`).join('');
document.getElementById('errs').textContent=s.errors.length?s.errors.join('\n'):'— 无异常 —'}catch(e){}}
setInterval(refresh,3000);refresh();
</script></body></html>"""


class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass

    def send_bytes(self, data: bytes, ctype: str, code: int = 200):
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def send_json(self, obj):
        self.send_bytes(json.dumps(obj, ensure_ascii=False).encode("utf-8"),
                        "application/json; charset=utf-8")

    def do_GET(self):
        path = urlparse(self.path).path
        if path == "/" or path == "/index.html":
            self.send_bytes(PAGE.encode("utf-8"), "text/html; charset=utf-8")
        elif path == "/status":
            self.send_json(status())
        elif path == "/frame":
            with GRABBER.lock:
                frame = GRABBER.frame
            self.send_bytes(frame or b"", "image/jpeg")
        elif path == "/stream":
            self.send_response(200)
            self.send_header("Content-Type",
                             "multipart/x-mixed-replace; boundary=--frameboundary")
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            last = 0
            try:
                while True:
                    with GRABBER.lock:
                        frame, stamp = GRABBER.frame, GRABBER.stamp
                    if stamp > last and frame:
                        last = stamp
                        self.wfile.write(b"--frameboundary\r\nContent-Type: image/jpeg\r\n"
                                         + f"Content-Length: {len(frame)}\r\n\r\n".encode()
                                         + frame + b"\r\n")
                        self.wfile.flush()
                    else:
                        time.sleep(0.08)
            except (BrokenPipeError, ConnectionResetError, OSError):
                pass
        else:
            self.send_bytes(b"not found", "text/plain", 404)

    def do_POST(self):
        path = urlparse(self.path).path
        n = int(self.headers.get("Content-Length", "0"))
        try:
            payload = json.loads(self.rfile.read(min(n, 4096)).decode("utf-8"))
        except Exception:
            self.send_json({"ok": False, "msg": "无效 JSON"})
            return
        if path == "/input":
            self.send_json({"ok": True, "result": do_input(payload)})
        elif path == "/cmd":
            self.send_json({"ok": True, "result": do_cmd(str(payload.get("cmd", "")))})
        else:
            self.send_bytes(b"not found", "text/plain", 404)


def main():
    threading.Thread(target=emulator_watchdog, daemon=True).start()
    GRABBER.refresh_size()
    GRABBER.start()
    print(f"魔法祈幻界试玩台已启动: http://{HOST}:{PORT}  (device={SERIAL})")
    try:
        ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        GRABBER.running = False


if __name__ == "__main__":
    main()
