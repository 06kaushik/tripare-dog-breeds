#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
adb get-state >/dev/null
mkdir -p docs/screens
capture() {
  read -r -p "$2 Press Return to capture. " reply
  adb exec-out screencap -p > "docs/screens/$1.png"
  test -s "docs/screens/$1.png"
}
capture light "Open Explore in light mode after sync."
capture dark "Switch the device to dark mode."
capture filters "Apply two filters and show the results."
capture traits "Open a breed and select Traits."
capture gallery "Open Gallery with a loaded photo and credits."
capture offline "Return to Explore and disconnect Wi-Fi and mobile data."
read -r -p "Reconnect, wait for sync, clear filters and press Return. " reply
adb shell dumpsys gfxinfo com.pawatlas reset >/dev/null
echo "Scroll continuously for 15 seconds."
sleep 5
adb shell dumpsys meminfo com.pawatlas >docs/screens/memory.txt
sleep 10
adb shell dumpsys gfxinfo com.pawatlas >docs/screens/frames.txt
python3 - <<'PY'
from pathlib import Path
p=Path("README.md")
s=p.read_text().split("<!-- captures -->")[0]
p.write_text(s+"<!-- captures -->\n\n"+"\n\n".join(f"![{name}](docs/screens/{name}.png)" for name in ["light","dark","filters","traits","gallery","offline"])+"\n")
PY
echo "Saved captures and diagnostics in docs/screens. Add the two profiler screenshots separately."
