import base64
import json
import os
import shutil
import subprocess
import time

import requests
from websockets.sync.client import connect

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
PORT = 9334
USER_DIR = os.path.join(os.environ.get("TEMP", r"C:\Users\DELL\AppData\Local\Temp"), "kbs_capture_profile2")
OUT = r"C:\Users\DELL\Desktop\coffee shop\site_shots2"
os.makedirs(OUT, exist_ok=True)
if os.path.isdir(USER_DIR):
    shutil.rmtree(USER_DIR, ignore_errors=True)

proc = subprocess.Popen([
    CHROME, "--headless=new", f"--remote-debugging-port={PORT}",
    f"--user-data-dir={USER_DIR}", "--hide-scrollbars", "--no-first-run",
    "--no-default-browser-check", "--disable-extensions",
    "--disable-background-networking", "about:blank",
], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

for _ in range(100):
    try:
        targets = requests.get(f"http://127.0.0.1:{PORT}/json/list", timeout=1).json()
        if targets:
            break
    except Exception:
        pass
    time.sleep(0.1)
else:
    raise RuntimeError("no devtools")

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
    return cmd("Runtime.evaluate", {"expression": expr, "returnByValue": True, "awaitPromise": await_promise}).get("result", {}).get("value")

def wait_ready(extra=1.0):
    for _ in range(100):
        if eval_js("document.readyState") == "complete":
            break
        time.sleep(0.1)
    eval_js("document.fonts && document.fonts.ready", await_promise=True)
    time.sleep(extra)

def shot(name):
    data = cmd("Page.captureScreenshot", {"format": "png", "fromSurface": True, "captureBeyondViewport": False, "optimizeForSpeed": False})["data"]
    path = os.path.join(OUT, name)
    with open(path, "wb") as f:
        f.write(base64.b64decode(data))
    print("saved", path)

def set_view(w, h):
    cmd("Emulation.setDeviceMetricsOverride", {"width": w, "height": h, "deviceScaleFactor": 2, "mobile": False, "screenWidth": w, "screenHeight": h})

cmd("Page.enable"); cmd("Runtime.enable")
set_view(1890, 1000)

# menu book, scroll heading to just below topbar
cmd("Page.navigate", {"url": "http://127.0.0.1:8765/menu.html?v=fix3"})
wait_ready(1.5)
eval_js("""
document.documentElement.style.scrollBehavior='auto';
const el=document.querySelector('#book-title');
el.scrollIntoView({block:'start'});
window.scrollBy(0,-96);
""")
time.sleep(1.2)
for i in range(5):
    eval_js(f"document.querySelector('.chapter-tab[data-spread=\"{i}\"]').click()")
    time.sleep(0.6)
    shot(f"book_{i}.png")

# branches with full viewport
set_view(1890, 1000)
cmd("Page.navigate", {"url": "http://127.0.0.1:8765/index.html?v=fix3"})
wait_ready(1.5)
eval_js("""
document.documentElement.style.scrollBehavior='auto';
const el=document.querySelector('#branches-title');
el.scrollIntoView({block:'start'});
window.scrollBy(0,-100);
""")
time.sleep(1.2)
for i, name in [(0, "chetty"), (2, "anna"), (5, "lawspet")]:
    eval_js(f"document.querySelector('.branch-card[data-branch=\"{i}\"]').click()")
    time.sleep(0.8)
    shot(f"branch_{name}_tall.png")

ws.close(); proc.terminate()
try: proc.wait(timeout=5)
except Exception: proc.kill()
print("done")
