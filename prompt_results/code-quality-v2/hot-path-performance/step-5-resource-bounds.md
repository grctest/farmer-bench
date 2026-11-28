# Step 5 — Resource bounds

Evidence: **[SRC]**.

- **Grid LOD**: `lod.ts#estimateGridMB` enforces `maxGridMB`; `bun run bench:tick` reports a 3.7 MB raster under the realism config and stays below the 500 ms/tick budget. [RT]
- **Prefix cache**: `rng.ts:128-131` caps framed prefixes at 1024 with insertion-order eviction — the model for O-4. [SRC]
- **Observation cache**: `observe.ts#cachedObservation` already FIFO-caps at 16; O-3 introduces no new cache, it only reuses this one. [SRC]
- **Rollup cache (finding 2)**: `rollup-cache.ts:54-66` creates an unbounded `entries` Map; `cachedZoneMean:133-156` inserts every `(scope, field, zone, layer, version)` key with no `MAX_ENTRIES`; `liveCaches:49` is a `WeakRef[]` whose dead refs are filtered at `:70-77` but never spliced, so the registry array itself grows monotonically. This conflicts with `lat.md/design-decisions.md#Resource discipline` ("caches are bounded"). [SRC]
- **Heap**: tick benchmark peak delta 19.59 MB; no unbounded growth observed in the measured window, but the rollup keyspace is not capped by construction. [RT]

O-4 restores the documented bounded-cache contract without changing any engine value.
