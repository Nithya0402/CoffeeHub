import subprocess, sys, io

chrome = r'C:\Program Files\Google\Chrome\Application\chrome.exe'
url = sys.argv[1]
out = sys.argv[2]
cmd = [chrome, '--headless', '--disable-gpu', '--no-sandbox', '--virtual-time-budget=5000', '--dump-dom', url]
res = subprocess.run(cmd, capture_output=True)
with io.open(out, 'w', encoding='utf-8', errors='replace') as f:
    f.write(res.stdout.decode('utf-8', 'replace'))
print('exit', res.returncode, 'len', len(res.stdout))
