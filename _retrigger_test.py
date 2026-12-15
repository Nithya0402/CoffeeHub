import json, os, subprocess, time
import requests
from websockets.sync.client import connect

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
PORT = 9344
USER_DIR = os.path.join(os.environ.get("TEMP", r"C:\Users\DELL\AppData\Local\Temp"), f"kbs_retrigger_{int(time.time())}")
proc = subprocess.Popen([CHROME, "--headless=new", f"--remote-debugging-port={PORT}", f"--user-data-dir={USER_DIR}",
    "--hide-scrollbars", "--no-first-run", "--no-default-browser-check", "--disable-extensions",
    "--autoplay-policy=no-user-gesture-required", "about:blank"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
for _ in range(100):
    try:
        targets = requests.get(f"http://127.0.0.1:{PORT}/json/list", timeout=1).json()
        if targets: break
    except Exception: pass
    time.sleep(0.1)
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
cmd("Page.enable"); cmd("Runtime.enable")
cmd("Emulation.setDeviceMetricsOverride", {"width":1890,"height":858,"deviceScaleFactor":1,"mobile":False,"screenWidth":1890,"screenHeight":858})
cmd("Page.navigate", {"url":"http://127.0.0.1:8765/index.html?v=retrigger1"})
time.sleep(3)
print("at load:", ev("JSON.stringify({y:scrollY, cls:document.querySelector('.hero').className, r:document.querySelector('.hero').getBoundingClientRect().height, vh:innerHeight})"))
ev("document.documentElement.style.scrollBehavior='auto'; window.scrollTo({top:1600, behavior:'instant'})")
for i in range(4):
    time.sleep(0.5)
    print("down", i, ev("JSON.stringify({y:scrollY, cls:document.querySelector('.hero').className})"))
ev("window.scrollTo({top:0, behavior:'instant'})")
for i in range(6):
    time.sleep(0.5)
    print("up", i, ev("JSON.stringify({y:scrollY, cls:document.querySelector('.hero').className, rect:document.querySelector('.hero').getBoundingClientRect().top})"))
ws.close(); proc.terminate()
try: proc.wait(timeout=5)
except Exception: proc.kill()
