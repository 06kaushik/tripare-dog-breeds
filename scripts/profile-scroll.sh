#!/usr/bin/env bash
set -euo pipefail
app=com.pawatlas
adb get-state >/dev/null
pid=$(adb shell pidof "$app" | tr -d '\r')
[ -n "$pid" ] || { echo 'Open Paw Atlas first.'; exit 1; }
dir="docs/screens/run-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$dir"
read -r -p 'Wait for all breeds, clear filters, then press Return and leave the screen still. ' reply
echo 'phase,pss_kib,native_kib,graphics_kib,java_kib' > "$dir/results.csv"
sample() {
  local phase="$1"
  adb shell dumpsys meminfo "$app" > "$dir/$phase.txt"
  awk -v p="$phase" -v pid="$pid" -v csv="$dir/results.csv" '
    /MEMINFO in pid/ {if ($5 != pid) exit 2}
    /Native Heap:/ {n=$3}
    /Java Heap:/ {j=$3}
    /Graphics:/ {g=$2}
    /TOTAL PSS:/ {
      print p "," $3 "," n "," g "," j >> csv
      printf "%-9s PSS %5.1f MiB   Native %4.1f   Graphics %4.1f   Java %4.1f\n", p,$3/1024,n/1024,g/1024,j/1024
      seen=1
    }
    END {if (!seen) exit 1}' "$dir/$phase.txt"
}
sleep 5
sample idle
read -r -p 'Press Return and scroll continuously until STOP. ' reply
adb shell dumpsys gfxinfo "$app" reset >/dev/null
for i in {1..8}; do sleep 2; sample "scroll-$i"; done
echo 'STOP. Leave the list open for 10 seconds.'
adb shell dumpsys gfxinfo "$app" > "$dir/frames.txt"
sleep 10
sample settled
awk -F, '/^scroll-/ {s+=$2; if ($2>m) m=$2; k++} END {printf "Scroll mean %.1f MiB   peak %.1f MiB\n",s/k/1024,m/1024}' "$dir/results.csv"
grep -E '^(Total frames rendered|Janky frames:|95th percentile)' "$dir/frames.txt" || true
echo "Saved results in $dir"
