import base64
import json
import os
import shutil
import subprocess
import time
import urllib.request

import requests
from websockets.sync.client import connect

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
PORT = 9333
USER_DIR = os.path.join(os.environ.get("TEMP", r"C:\Users\DELL\AppData\Local\Temp"), "kbs_capture_profile")
OUT = r"C:\Users\DELL\Desktop\coffee shop\site_shots"
os.makedirs(OUT, exist_ok=True)
if os.path.isdir(USER_DIR):
    shutil.rmtree(USER_DIR, ignore_errors=True)

proc = subprocess.Popen([
    CHROME,
    "--headless=new",
    f"--remote-debugging-port={PORT}",
    f"--user-data-dir={USER_DIR}",
    "--hide-scrollbars",
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-extensions",
    "--disable-background-networking",
    "about:blank",
], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

# wait for devtools
for _ in range(100):
    try:
        targets = requests.get(f"http://127.0.0.1:{PORT}/json/list", timeout=1).json()
        if targets:
            break
    except Exception:
        pass
    time.sleep(0.1)
else:
    raise RuntimeError("Chrome devtools did not start")

page = next(t for t in targets if t.get("type") == "page")
ws = connect(page["webSocketDebuggerUrl"], max_size=80 * 1024 * 1024)

counter = 0
def cmd(method, params=None):
    global counter
    counter += 1
    mid = counter
    ws.send(json.dumps({"id": mid, "method": method, "params": params or {}}))
    while True:
        msg = json.loads(ws.recv())
        if msg.get("id") == mid:
            if "error" in msg:
                raise RuntimeError(f"{method}: {msg['error']}")
            return msg.get("result", {})

def eval_js(expr, await_promise=False):
    res = cmd("Runtime.evaluate", {
        "expression": expr,
        "returnByValue": True,
        "awaitPromise": await_promise,
    })
    return res.get("result", {}).get("value")

def wait_ready(extra=1.0):
    for _ in range(100):
        state = eval_js("document.readyState")
        if state == "complete":
            break
        time.sleep(0.1)
    eval_js("document.fonts && document.fonts.ready", await_promise=True)
    time.sleep(extra)

def shot(name):
    data = cmd("Page.captureScreenshot", {
        "format": "png",
        "fromSurface": True,
        "captureBeyondViewport": False,
        "optimizeForSpeed": False,
    })["data"]
    path = os.path.join(OUT, name)
    with open(path, "wb") as f:
        f.write(base64.b64decode(data))
    print("saved", path)

cmd("Page.enable")
cmd("Runtime.enable")
cmd("Emulation.setDeviceMetricsOverride", {
    "width": 1890,
    "height": 858,
    "deviceScaleFactor": 2,
    "mobile": False,
    "screenWidth": 1890,
    "screenHeight": 858,
})

# ---------------- MENU BOOK ----------------
cmd("Page.navigate", {"url": "http://127.0.0.1:8765/menu.html?v=fix2"})
wait_ready(1.5)
eval_js("""
document.documentElement.style.scrollBehavior = 'auto';
const el = document.querySelector('#menu-book');
el.scrollIntoView({block:'start'});
window.scrollBy(0, -88);
""")
time.sleep(1.2)
for i in range(5):
    eval_js(f"document.querySelector('.chapter-tab[data-spread=\"{i}\"]').click()")
    time.sleep(0.7)
    shot(f"menu_chapter_{i}.png")

# capture every item every price
eval_js("""
const el = document.querySelector('.menu-chapters');
el.scrollIntoView({block:'start'});
window.scrollBy(0, -100);
""")
time.sleep(1.0)
shot("menu_prices.png")

# ---------------- BRANCHES ----------------
cmd("Page.navigate", {"url": "http://127.0.0.1:8765/index.html?v=fix2"})
wait_ready(1.5)
eval_js("""
document.documentElement.style.scrollBehavior = 'auto';
const el = document.querySelector('#branches');
el.scrollIntoView({block:'start'});
window.scrollBy(0, -90);
""")
time.sleep(1.2)
for i, name in [(0, "chetty"), (2, "anna"), (5, "lawspet")]:
    eval_js(f"document.querySelector('.branch-card[data-branch=\"{i}\"]').click()")
    time.sleep(0.8)
    shot(f"branch_{name}.png")

ws.close()
proc.terminate()
try:
    proc.wait(timeout=5)
except Exception:
    proc.kill()
print("done")
