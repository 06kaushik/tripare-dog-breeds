#!/usr/bin/env bash
set -euo pipefail
adb get-state >/dev/null
adb shell pidof com.pawatlas >/dev/null
echo 'Scroll through the unfiltered breed list until sampling finishes.'
for i in {1..8}; do
  sleep 2
  adb shell dumpsys meminfo com.pawatlas | awk -v n="$i" '/TOTAL PSS:/ {printf "Sample %d   %.1f MiB PSS\n", n,$3/1024}'
done
