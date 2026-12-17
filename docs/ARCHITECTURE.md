# Architecture

The navigator passes a breed ID. Both screens read the same Zustand store so a successful detail request updates the corresponding list entry. The selected filters and search input belong to Explore and survive a trip to the detail screen.

```mermaid
flowchart TD
  Boot[Launch] --> Restore[Read index and breed records]
  Restore --> Store[Zustand catalog]
  Restore --> Network{Online and due?}
  Network -->|Yes| API[Dog API v2]
  Retry[Reconnect or pull to refresh] --> API
  API --> Parse[Validate and normalize pages]
  Parse --> Check{All IDs and groups present?}
  Check -->|Yes| Replace[Replace catalog and timestamp]
  Check -->|No| Merge[Merge valid pages and keep timestamp]
  Replace --> Store
  Merge --> Store
  Store --> Disk[AsyncStorage]
  Store --> List[Grouped list]
  Store --> Details[Breed detail]
  Details -->|Refresh one ID| API
```

## Records

| Key | Value |
| --- | --- |
| atlas.v1 | JSON index with breed IDs, group ID to name map and last complete sync in Unix milliseconds |
| atlas.v1 followed by a breed UUID | One JSON record with identity, search text, normalized measurements, tags, ordered trait scores, group ID and up to nine photo references with credits |
| CacheDir/atlas | Image files indexed by sanitized variant URL |

The index is written after the batch of records. A missing record invalidates freshness on restart. The two writes are separate, so interruption can leave mixed versions until the next sync. A schema change that reorders scores requires a new key prefix or migration.

## Failure paths

The first page supplies total and last page. Later requests run in pairs. Network failures retry twice after 500 ms and 1 s with a 12 s timeout per attempt. A malformed page is rejected. The first launch progressively presents successful pages. A warm refresh keeps saved rows visible. The completeness check counts distinct IDs and checks group references before advancing freshness.

A one-hour freshness window controls automatic refresh on startup and foreground entry. NetInfo also triggers a refresh on reconnect while the app is running. A terminated app resumes on launch. Detail refresh uses the same request policy and leaves the saved record visible on failure. Image downloads use a separate queue and can fail independently.
