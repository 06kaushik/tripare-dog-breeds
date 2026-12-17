# Technical decisions

## Rendering cost

283 names would be cheap to render. Each real record can contain nine photos with credits, eleven traits, alternate names, coat and origin data. Parsing and decoding all that inside a row would waste frame time. The mapper prepares searchable text and size once. SectionList starts with nine items, adds up to six per batch and keeps a seven-viewport window. A memoized row displays one thumbnail, the name, size and two tags. Row height remains flexible for long breed names and larger system fonts.

## Data and storage

Zustand provides ID-based subscriptions without duplicating detail objects in navigation state. AsyncStorage keeps the small directory available across launches. One key per breed avoids putting the complete payload into one Android database row. In-memory filtering is reasonable at this scale. A larger dataset with complex indexing would justify SQLite queries.

A custom hook coordinates hydration, network state and foreground events. The API request uses page[size]=48 and follows the returned page count. The default page size can differ. All pages form one local catalog so searches cover every downloaded breed. Manual refresh bypasses freshness.

## Discovery

Search waits 250 ms and matches case-insensitive substrings in names and aliases. Choices within a category are alternatives. All categories must match and every selected trait must reach the chosen threshold. Missing measurements stay unknown. Size uses the mean of available male and female weight endpoints in kg. Cutoffs are 10, 25 and 45 kg for medium, large and giant. Wire comes from coat type and can coexist with a length. Exercise uses a 180-minute display scale and preserves the reported number. Other traits use five points.

## Images

The list downloads thumbnails on demand. Opening a breed requests a medium image and gallery pages load as they mount. A saved thumbnail can stand in for a missing medium. Large originals are avoided when smaller variants exist. Downloads write to temporary files and move into a 32 MiB disk cache after validation. Oldest entries are evicted first, with reads updating recency in memory. Restart reconstructs order from modification times. The OS may purge cached files. Unvisited or evicted photos show initials offline. Breed facts, photo credits and filtering remain available independently.
