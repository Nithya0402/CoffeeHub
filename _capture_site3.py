import base64, json, os, shutil, subprocess, time
import requests
from websockets.sync.client import connect

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
PORT = 9335
USER_DIR = os.path.join(os.environ.get("TEMP", r"C:\Users\DELL\AppData\Local\Temp"), "kbs_capture_profile3")
OUT = r"C:\Users\DELL\Desktop\coffee shop\site_shots3"
os.makedirs(OUT, exist_ok=True)
if os.path.isdir(USER_DIR): shutil.rmtree(USER_DIR, ignore_errors=True)
proc = subprocess.Popen([CHROME, "--headless=new", f"--remote-debugging-port={PORT}", f"--user-data-dir={USER_DIR}",
    "--hide-scrollbars", "--no-first-run", "--no-default-browser-check", "--disable-extensions",
    "--disable-background-networking", "about:blank"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
for _ in range(100):
    try:
        targets = requests.get(f"http://127.0.0.1:{PORT}/json/list", timeout=1).json()
        if targets: break
    except Exception: pass
    time.sleep(0.1)
else: raise RuntimeError("no devtools")
page = next(t for t in targets if t.get("type") == "page")
ws = connect(page["webSocketDebuggerUrl"], max_size=80*1024*1024)
counter = 0
def cmd(method, params=None):
    global counter
    counter += 1
    mid = counter
    ws.send(json.dumps({"id": mid, "method": method, "params": params or {}}))
    while True:
        msg = json.loads(ws.recv())
        if msg.get("id") == mid:
            if "error" in msg: raise RuntimeError(f"{method}: {msg['error']}")
            return msg.get("result", {})
def ev(expr, await_promise=False):
    return cmd("Runtime.evaluate", {"expression": expr, "returnByValue": True, "awaitPromise": await_promise}).get("result", {}).get("value")
def ready(extra=1.0):
    for _ in range(100):
        if ev("document.readyState") == "complete": break
        time.sleep(0.1)
    ev("document.fonts && document.fonts.ready", await_promise=True)
    time.sleep(extra)
def shot(name):
    data = cmd("Page.captureScreenshot", {"format":"png","fromSurface":True,"captureBeyondViewport":False,"optimizeForSpeed":False})["data"]
    with open(os.path.join(OUT,name), "wb") as f: f.write(base64.b64decode(data))
    print("saved", name)
cmd("Page.enable"); cmd("Runtime.enable")
cmd("Emulation.setDeviceMetricsOverride", {"width":1890,"height":1000,"deviceScaleFactor":2,"mobile":False,"screenWidth":1890,"screenHeight":1000})
cmd("Page.navigate", {"url":"http://127.0.0.1:8765/menu.html?v=fix4"})
ready(1.5)
# price section
ev("""
document.documentElement.style.scrollBehavior='auto';
const h=document.querySelector('.menu-chapters h2');
h.scrollIntoView({block:'start'});
window.scrollBy(0,-110);
""")
time.sleep(1.0)
shot("prices_tall.png")
# menu showcase top
ev("""
document.documentElement.style.scrollBehavior='auto';
const el=document.querySelector('.menu-showcase');
el.scrollIntoView({block:'start'});
window.scrollBy(0,-100);
""")
time.sleep(1.0)
shot("showcase_tall.png")
ws.close(); proc.terminate()
try: proc.wait(timeout=5)
except Exception: proc.kill()
print("done")
