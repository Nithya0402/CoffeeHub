import base64, json, os, shutil, subprocess, time
import requests
from websockets.sync.client import connect

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
PORT = 9341
USER_DIR = os.path.join(os.environ.get("TEMP", r"C:\Users\DELL\AppData\Local\Temp"), f"kbs_hero_{int(time.time())}")
OUT = r"C:\Users\DELL\Desktop\coffee shop\hero_shots"
os.makedirs(OUT, exist_ok=True)
if os.path.isdir(USER_DIR): shutil.rmtree(USER_DIR, ignore_errors=True)

proc = subprocess.Popen([CHROME, "--headless=new", f"--remote-debugging-port={PORT}", f"--user-data-dir={USER_DIR}",
    "--hide-scrollbars", "--no-first-run", "--no-default-browser-check", "--disable-extensions",
    "--disable-background-networking", "--autoplay-policy=no-user-gesture-required", "about:blank"],
    stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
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
def set_view(w, h, dpr=2):
    cmd("Emulation.setDeviceMetricsOverride", {"width":w,"height":h,"deviceScaleFactor":dpr,"mobile":False,"screenWidth":w,"screenHeight":h})

cmd("Page.enable"); cmd("Runtime.enable")
cmd("Page.addScriptToEvaluateOnNewDocument", {"source": "window.__errs=[];window.addEventListener('error',e=>window.__errs.push(String(e.message)));"})

# desktop 16:9
set_view(1890, 858)
cmd("Page.navigate", {"url":"http://127.0.0.1:8765/index.html?v=hero1"})
ready(1.2)
time.sleep(2.6)
print("errors:", ev("window.__errs"))
print("class:", ev("document.querySelector('.hero').className"))
print("hero rect:", ev("JSON.stringify(document.querySelector('.hero').getBoundingClientRect())"))
print("content rect:", ev("JSON.stringify(document.querySelector('.hero-content').getBoundingClientRect())"))
print("title rect:", ev("JSON.stringify(document.querySelector('.hero-title').getBoundingClientRect())"))
print("actions rect:", ev("JSON.stringify(document.querySelector('.hero-actions').getBoundingClientRect())"))
print("marquee rect:", ev("JSON.stringify(document.querySelector('.hero-heritage-marquee').getBoundingClientRect())"))
print("overflow:", ev("document.documentElement.scrollWidth + 'x' + document.documentElement.scrollHeight"))
shot("hero_desktop.png")

# compact desktop
set_view(1366, 768, 2)
cmd("Page.navigate", {"url":"http://127.0.0.1:8765/index.html?v=hero1wide"})
ready(1.0)
time.sleep(2.4)
print("1366 actions:", ev("JSON.stringify(document.querySelector('.hero-actions').getBoundingClientRect())"))
print("1366 marquee:", ev("JSON.stringify(document.querySelector('.hero-heritage-marquee').getBoundingClientRect())"))
shot("hero_1366.png")

# small desktop / tablet
set_view(1024, 768, 2)
cmd("Page.navigate", {"url":"http://127.0.0.1:8765/index.html?v=hero1tab"})
ready(1.0)
time.sleep(2.4)
shot("hero_1024.png")

set_view(1890, 858)
# mid-animation screenshot
cmd("Page.navigate", {"url":"http://127.0.0.1:8765/index.html?v=hero1b"})
ready(0.15)
time.sleep(0.95)
shot("hero_mid.png")

# mobile
set_view(390, 844, 2)
cmd("Page.navigate", {"url":"http://127.0.0.1:8765/index.html?v=hero1c"})
ready(1.0)
time.sleep(2.4)
print("m errors:", ev("window.__errs"))
print("m content rect:", ev("JSON.stringify(document.querySelector('.hero-content').getBoundingClientRect())"))
print("m hero height:", ev("document.querySelector('.hero').offsetHeight"))
shot("hero_mobile.png")

# reduced motion
cmd("Emulation.setEmulatedMedia", {"features":[{"name":"prefers-reduced-motion","value":"reduce"}]})
set_view(1890, 858, 2)
cmd("Page.navigate", {"url":"http://127.0.0.1:8765/index.html?v=hero1d"})
ready(1.0)
time.sleep(0.8)
print("reduce class:", ev("document.querySelector('.hero').className"))
print("reduce title transform:", ev("getComputedStyle(document.querySelector('.hero-title .reveal-line > span')).transform"))
print("reduce opacity:", ev("getComputedStyle(document.querySelector('.kbs-badge-reveal')).opacity"))
shot("hero_reduced.png")

ws.close(); proc.terminate()
try: proc.wait(timeout=5)
except Exception: proc.kill()
print("done")
