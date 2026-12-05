#!/bin/bash
# Capture the 4 entry screenshots from the local build with headless Chrome.
set -e
cd ~/workspace/makefun/entries/space-game-2d
CHROME=/home/hatch/.cache/puppeteer/chrome/linux-158.0.8127.88/chrome-linux64/chrome
(node serve.ts --port 8907 >/dev/null 2>&1 &)
sleep 1.5
for spec in "1-cover console" "2-chart chart" "3-fragment world" "4-beacon beacon" "5-dossier dossier"; do
  set -- $spec
  "$CHROME" --headless=new --disable-gpu --use-angle=swiftshader \
    --no-sandbox --hide-scrollbars --window-size=1280,720 \
    --virtual-time-budget=6000 --screenshot=/tmp/$1.png \
    "http://localhost:8907/?shot=$2" >/dev/null 2>&1 || true
done
python3 - <<'PY'
from PIL import Image
import os
for name in ["1-cover", "2-chart", "3-fragment", "4-beacon", "5-dossier"]:
    src = f"/tmp/{name}.png"
    if os.path.exists(src):
        Image.open(src).convert("RGB").save(f"/home/hatch/workspace/makefun/entries/space-game-2d/screenshots/{name}.jpg", quality=88)
        print(name, "ok")
    else:
        print(name, "MISSING")
PY
pkill -f "serve.ts --port 8907" 2>/dev/null || true
echo CAPTURE_DONE
