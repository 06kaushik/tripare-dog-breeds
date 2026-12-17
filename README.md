# Paw Atlas

A React Native 0.77.3 breed explorer for Android and iOS. Search by name or nickname, combine filters and compare breed traits. The first sync downloads the directory from [Dog API v2](https://dogapi.dog/docs/api-v2). No account or key is needed.

## Quick start

Use Node 22 LTS and npm. For Android, install JDK 17, Android Studio, SDK Platform 35, Build Tools 35.0.0 and NDK 27.1.12297006. Set ANDROID_HOME and put platform-tools on PATH. Start an emulator or connect a USB debugging device and check it with adb devices.

```bash
npm install
cp .env.example .env
npm run android
```

For a clean installation from the lockfile, use npm ci in place of npm install. If Metro doesn't start automatically, run npm start in another terminal. First builds may take longer while Gradle downloads dependencies.

On macOS with Xcode, Ruby and Bundler installed, run the following after installing npm dependencies.

```bash
bundle install
(cd ios && bundle exec pod install)
npm run ios
```

## Architecture overview

The first screen restores the saved catalog before subscribing to connectivity changes. A custom sync hook requests 48 records per page, reads pagination metadata and merges pages by breed ID. The live dataset checked during development contained 283 distinct IDs across six pages and nine groups.

Zustand exposes normalized records to a grouped SectionList and a typed native stack. Detail screens request a fresh record when online. AsyncStorage holds individual records and the catalog index. Photos have a separate 32 MiB disk budget. Previously viewed images can be reused offline while uncached photos show initials.

```mermaid
flowchart TD
  API[Dog API] --> Normalize[Validate and merge pages]
  Normalize --> Cache[Zustand cache]
  Cache --> Disk[AsyncStorage]
  Disk -->|Restore| Cache
  Cache --> Browse[Search and filters]
  Cache --> Breed[Overview, traits and gallery]
  Browse --> Photos[Disk image cache]
  Breed --> Photos
```

## Key decisions

- Zustand lets a detail view subscribe to one breed by ID.
- AsyncStorage fits the catalog size and avoids database migrations for a read-only directory.
- Automatic sync runs when stale at startup or foreground entry and on reconnect. Pull down to refresh. A partial refresh preserves cached records and the last successful timestamp.
- The navigation elements dependency is pinned to match React Navigation 7.1.6. Keep package-lock.json in version control.

See [Architecture](docs/ARCHITECTURE.md) and [Decisions](docs/DECISIONS.md).

## Checks

```bash
npm run typecheck
npm run lint
npm test
```

The eight Jest tests cover search, filters, missing data, sync recovery and offline gallery credits. GitHub Actions runs these on pushes and pull requests. With Maestro installed and the app running on Android, run `maestro test .maestro/browse.yaml` to check nickname search, traits and gallery navigation.

For a manual offline check, wait until the sync time appears, open a gallery and return to the directory. Disconnect the network, search for Monkey Terrier and reopen Affenpinscher. Restore connectivity and verify the sync indicator.

## Performance report

**POCO F1 · Android 15 · Release build · 17 December 2026**

After a cold restart with the catalog cached, scrolling averaged **128.7 MiB PSS**. In the earlier session, scrolling averaged **182.7 MiB**. Memory exceeded the 150 MB target during normal use.

| Session | Mean PSS | Sampled peak | Janky frames | Frame time p95 |
| --- | ---: | ---: | ---: | ---: |
| [Fresh process](docs/screens/run-20261217-120901/results.csv) | 128.7 MiB | 145.5 MiB | 13 of 974 (1.33%) | 19 ms |
| [Existing process](docs/screens/run-20261217-120430/results.csv) | 182.7 MiB | 194.1 MiB | 10 of 741 (1.35%) | 19 ms |

Android reported a 223 ms cold activity launch. A separate [Perfetto recording](docs/PERFORMANCE.md#perfetto-frame-analysis) averaged **57.9 FPS** across the active presentation interval. Sustained 60 FPS was not achieved in this sample. Time until search accepts input remains unmeasured. See the [performance report](docs/PERFORMANCE.md) for the test procedure, frame logs and memory breakdown.

![Perfetto frame intervals](docs/screens/frame-intervals.png)

![Release PSS samples](docs/screens/pss-samples.png)

### React Native DevTools · Debug build

| List rendering | JavaScript allocations |
| --- | --- |
| ![Ranked list render](docs/screens/render.webp) | ![Allocation timeline](docs/screens/memory.webp) |

See [profiling notes](docs/PERFORMANCE.md#react-native-devtools) for the selected commit and heap snapshot.

### Bundle sizes

| Platform | Minified JS | Hermes bytecode |
| --- | ---: | ---: |
| Android | 1,282,701 bytes | 1,987,548 bytes |
| iOS | 1,275,515 bytes | 1,977,815 bytes |

## Screenshots

Run `npm run capture` with one Android device connected, Python 3 and adb on PATH to refresh these screenshots.

<!-- captures -->

| Breed list in light mode | Breed list in dark mode |
| :---: | :---: |
| <img src="docs/screens/light.png" width="280" alt="Breed list in light mode"> | <img src="docs/screens/dark.png" width="280" alt="Breed list in dark mode"> |

| Filtered results | Offline browsing |
| :---: | :---: |
| <img src="docs/screens/filters.png" width="280" alt="Filtered results"> | <img src="docs/screens/offline.png" width="280" alt="Offline browsing"> |

| Temperament and trait scores | Gallery and photo credits |
| :---: | :---: |
| <img src="docs/screens/traits.png" width="280" alt="Temperament and trait scores"> | <img src="docs/screens/gallery.png" width="280" alt="Gallery and photo credits"> |

