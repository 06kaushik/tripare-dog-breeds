# Performance report

POCO F1 running Android 15, release build, React Native 0.77.3 with Hermes. Both sessions were recorded on 17 December 2026 with the Android cache changes in place. The device refresh rate was not recorded.

## Scrolling the 283-breed directory

| Metric | Existing process, 12:04 | Fresh process, 12:09 |
| --- | ---: | ---: |
| Idle PSS | 192.4 MiB | 99.6 MiB |
| Mean scrolling PSS | 182.7 MiB | 128.7 MiB |
| Highest scrolling sample | 194.1 MiB | 145.5 MiB |
| PSS after 10 seconds at rest | 174.9 MiB | 146.8 MiB |
| Native heap at rest | 54.8 MiB | 43.4 MiB |
| Graphics at rest | 36.2 MiB | 36.0 MiB |
| Java heap at rest | 7.2 MiB | 9.1 MiB |
| Rendered frames | 741 | 974 |
| Janky frames | 10 (1.35%) | 13 (1.33%) |
| 95th percentile frame time | 19 ms | 19 ms |
| Evidence | [Samples](screens/run-20261217-120430/results.csv) · [Frames](screens/run-20261217-120430/frames.txt) | [Samples](screens/run-20261217-120901/results.csv) · [Frames](screens/run-20261217-120901/frames.txt) |

![ADB memory samples](screens/pss-samples.png)

These samples come from the two release runs above. The separate Perfetto file contained no RSS track.

### Reading the results

- **Memory.** The target is under 150 MB, or about 143.1 MiB using decimal MB. The fresh run averaged 128.7 MiB, but its highest scrolling sample reached 145.5 MiB (152.6 MB). The existing process also exceeded the target. Both runs used the same build. Restarting changed the initial memory footprint, so the difference cannot be attributed to a code change.
- **Startup.** With the cache intact, Android reported a cold activity launch of 223 ms and a wait time of 227 ms. The three-second target concerns a usable screen. Measuring when the first search succeeds would establish that timing.
- **Scrolling.** Both runs had a 19 ms p95 frame time. At 60 FPS the frame budget is about 16.7 ms. The jank percentages describe missed deadlines. The independent frame timeline below measures presentation cadence. Filter transitions were not isolated.

## Perfetto frame analysis

The 20.001 s recording contained 687 distinct Paw Atlas presentation timestamps from 1.065 s to 12.911 s. The 686 intervals spanned 11.846 s, giving **57.9 FPS**. This falls short of sustained 60 FPS. No app frames were observed outside this window. Build mode for this capture was unconfirmed.

![Time between successive presentations](screens/frame-intervals.png)

Median spacing was 16.71 ms, p95 was 16.73 ms and the longest gap was 83.53 ms. Spacing measures how often frames reached the display. FrameTimeline separately marked 169 frames on time, 508 late with buffer stuffing and 10 late with an app deadline miss. Queued frames can arrive at regular intervals while appearing later than scheduled. These categories use different criteria from the earlier gfxinfo jank counts.

The [SQL query](frames.sql) matches MainActivity surface frames to their SurfaceFlinger display frames using the display token. The [presentation data](screens/presentation.csv) contains only frame timing and classification for Paw Atlas. The full device trace is excluded.

## Memory decisions

The list keeps one photo reference per breed after persistence and reads full credits when the gallery opens. The three-viewport SectionList window limits mounted rows. AsyncStorage restores up to 32 records per batch. On Android, Fresco budgets 6 MiB for decoded images and 1 MiB for encoded images, separate from the 32 MiB disk cache. Visible images and graphics buffers also use memory outside these cache budgets.

## Reproduce the measurements

Use one connected device. Install the release build, wait for all 283 records and clear the filters. Profile once in the current session and again after restarting with storage intact.

```bash
npm run android -- --mode release
bash scripts/profile-scroll.sh
adb shell am force-stop com.pawatlas
adb shell am start -W -n com.pawatlas/.MainActivity
bash scripts/profile-scroll.sh
```

The script records idle memory, resets frame statistics, then collects eight PSS samples roughly two seconds apart during continuous scrolling. It captures frame statistics and waits ten seconds for a final memory sample. Each run writes to its own directory under `docs/screens`. The highest sample may miss brief spikes between readings.

## React Native DevTools

The following captures were taken on the POCO F1 in a debug session. Release memory measurements and display frame timings are reported separately above.

### List rendering

![React Native Profiler ranked view](screens/render.webp)

The selected commit took 18.9 ms to render. VirtualizedList accounted for 8.5 ms, one memoized Row for 0.2 ms and one Photo for 0.1 ms. The recording contains 391 commits. The unfiltered catalog contains 283 breeds and SectionList mounts only a window of rows. The debug console flagged a slow list update during profiling.

### JavaScript allocations

![React Native DevTools allocation timeline](screens/memory.webp)

The allocation timeline shows a 31.5 MB JavaScript heap snapshot and a selected size of 7.8 MB. These figures describe the JavaScript runtime. Use the Android PSS samples above for whole-process memory. A single snapshot cannot establish a leak.

### Further checks

Measure cached launch until search accepts input across three runs and report the median. Repeat the longer scrolling session to investigate memory growth.

## Production bundles

React Native 0.77.3, Hermes enabled. Each build used the same lockfile. Sizes in bytes.

| Platform | Metro JS | Gzip JS | Hermes bytecode | Copied assets |
| --- | ---: | ---: | ---: | ---: |
| Android | 1,282,701 | 326,387 | 1,987,548 | 6,299 |
| iOS | 1,275,515 | 325,088 | 1,977,815 | 5,518 |

JS, gzip and bytecode are alternative representations. The numbers exclude native frameworks, remote images and signing overhead. Reproduce on macOS from the project root.

```bash
mkdir -p /tmp/atlas/assets
npx react-native bundle --platform android --entry-file index.js --dev false --bundle-output /tmp/atlas/main.js --assets-dest /tmp/atlas/assets
node_modules/react-native/sdks/hermesc/osx-bin/hermesc -O -emit-binary -out /tmp/atlas/main.hbc /tmp/atlas/main.js
wc -c /tmp/atlas/main.*
```

