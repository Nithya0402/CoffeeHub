import base64, json, os, subprocess, time
import requests
from websockets.sync.client import connect

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
PORT = 9346
USER_DIR = os.path.join(os.environ.get("TEMP", r"C:\Users\DELL\AppData\Local\Temp"), f"kbs_heroframes_{int(time.time())}")
OUT = r"C:\Users\DELL\Desktop\coffee shop\hero_frames"
os.makedirs(OUT, exist_ok=True)
proc = subprocess.Popen([CHROME, "--headless=new", f"--remote-debugging-port={PORT}", f"--user-data-dir={USER_DIR}",
    "--hide-scrollbars", "--no-first-run", "--no-default-browser-check", "--disable-extensions",
    "--autoplay-policy=no-user-gesture-required", "about:blank"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
for _ in range(150):
    try:
        targets = requests.get(f"http://127.0.0.1:{PORT}/json/list", timeout=1).json()
        if targets: break
    except Exception: pass
    time.sleep(0.1)
else: raise RuntimeError("no devtools")
page = next(t for t in targets if t.get("type") == "page")
ws = connect(page["webSocketDebuggerUrl"], max_size=200*1024*1024)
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
def shot(name):
    data = cmd("Page.captureScreenshot", {"format":"png","fromSurface":True,"captureBeyondViewport":False,"optimizeForSpeed":False})["data"]
    with open(os.path.join(OUT, name), "wb") as f: f.write(base64.b64decode(data))

cmd("Page.enable"); cmd("Runtime.enable")
cmd("Emulation.setDeviceMetricsOverride", {"width":1890,"height":858,"deviceScaleFactor":2,"mobile":False,"screenWidth":1890,"screenHeight":858})
cmd("Page.navigate", {"url":"http://127.0.0.1:8765/index.html?v=heroframes1"})
for _ in range(150):
    if ev("document.readyState") == "complete": break
    time.sleep(0.1)
ev("document.fonts && document.fonts.ready", await_promise=True)
time.sleep(1.2)

# Freeze the backing video, restart the reveal, then freeze every CSS animation.
print("anims:", ev("""(() => {
  const v = document.querySelector('.hero-media video');
  if (v) { v.pause(); try { v.currentTime = 2.2; } catch (e) {} }
  window.scrollTo({top: 0, behavior: 'instant'});
  const hero = document.querySelector('.hero');
  hero.classList.remove('is-live');
  void hero.offsetWidth;
  hero.classList.add('is-live');
  const anims = document.getAnimations();
  anims.forEach((a) => { a.pause(); a.currentTime = 0; });
  return anims.length;
})()"""))
time.sleep(0.8)

duration = 3.5
fps = 30
count = int(duration * fps) + 1
for i in range(count):
    t_ms = (i / fps) * 1000.0
    ev(f"document.getAnimations().forEach((a) => {{ a.pause(); a.currentTime = {t_ms:.3f}; }}); true")
    time.sleep(0.012)
    shot(f"frame_{i:04d}.png")
    if i % 10 == 0:
        print("frame", i, "t", round(i / fps, 2))

ws.close(); proc.terminate()
try: proc.wait(timeout=5)
except Exception: proc.kill()
print("captured", count, "frames")
