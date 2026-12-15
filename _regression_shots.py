import base64, json, os, subprocess, time
import requests
from websockets.sync.client import connect

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
PORT = 9345
USER_DIR = os.path.join(os.environ.get("TEMP", r"C:\Users\DELL\AppData\Local\Temp"), f"kbs_regress_{int(time.time())}")
OUT = r"C:\Users\DELL\Desktop\coffee shop\regression_shots"
os.makedirs(OUT, exist_ok=True)
proc = subprocess.Popen([CHROME, "--headless=new", f"--remote-debugging-port={PORT}", f"--user-data-dir={USER_DIR}",
    "--hide-scrollbars", "--no-first-run", "--no-default-browser-check", "--disable-extensions",
    "--autoplay-policy=no-user-gesture-required", "about:blank"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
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
            if "error" in msg: raise RuntimeError(msg["error"])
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
cmd("Emulation.setDeviceMetricsOverride", {"width":1890,"height":858,"deviceScaleFactor":2,"mobile":False,"screenWidth":1890,"screenHeight":858})
cmd("Page.navigate", {"url":"http://127.0.0.1:8765/index.html?v=regress1"})
ready(1.0)
time.sleep(2.6)
print("overflow:", ev("document.documentElement.scrollWidth + 'x' + innerWidth"))

for name, sel in [("ritual", "#ritual"), ("pack", "#pack"), ("branches", "#branches")]:
    ev(f"(() => {{ document.documentElement.style.scrollBehavior='auto'; const e=document.querySelector('{sel}'); const y=e.getBoundingClientRect().top + scrollY - 86; window.scrollTo({{top:y, behavior:'instant'}}); return true; }})()")
    time.sleep(1.0)
    shot(f"index_{name}.png")
    print(name, "scroll:", ev("scrollY"), "overflow:", ev("document.documentElement.scrollWidth + 'x' + innerWidth"))

# re-trigger check
ev("window.scrollTo(0, 1200)")
time.sleep(0.6)
print("hero after scroll away:", ev("document.querySelector('.hero').className"))
ev("window.scrollTo(0, 0)")
time.sleep(0.5)
print("hero after scroll back:", ev("document.querySelector('.hero').className"))
shot("hero_back.png")

# menu page check
cmd("Page.navigate", {"url":"http://127.0.0.1:8765/menu.html?v=regress2"})
ready(1.0)
time.sleep(1.4)
print("menu body:", ev("document.body.className"))
print("menu main section max-width:", ev("getComputedStyle(document.querySelector('main > section')).maxWidth"))
print("menu main section padding:", ev("getComputedStyle(document.querySelector('main > section')).paddingLeft"))
shot("menu_top.png")

ws.close(); proc.terminate()
try: proc.wait(timeout=5)
except Exception: proc.kill()
print("done")
