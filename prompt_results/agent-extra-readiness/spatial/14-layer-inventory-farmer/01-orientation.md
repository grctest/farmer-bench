# Stage 1 — Orientation (seed 1)

**Verdict: PARTIAL.** An agent can discover a field's grid geometry, cached checksum and dirty-zone hints, but not the declared layer/channel inventory or its live values.

**Doc intent.** `lat.md/spatial-realism.md#Grid truth` declares "18 SoA float layers … plus per-tick weights and six running-day accumulators closed to `q_day` at Night only", and `lat.md/spatial-internals.md#Cell addressing and hashing` says `hashCells` covers the tracked fields. `README.md:14` gates these structures behind `--ruleset realism_v1`; standard runs allocate no rasters.

**Source-verified.** The public tool is `get_grid_status` in `src/farmbench/tools/registry/grid.ts:78-184` (registered at `tools/registry.ts:43,126`), **not** `tools/registry/observability.ts` as the prompt cites. Its `data` shape (`:171-180`) contains `grids`, `total`, `nextCursor`, `snapshotId`. Each row (`:143-168`) contains `fieldId`, `grid`, `liveGrid`, `activeOrders`, `dirtyZones`, `snapshotLayers`. `snapshotLayers` exposes only `layer` + `dirtyChunkIds` (`:160-167`); no values. `liveGridSummary` (`:36-72`) returns `checksum`, `moistureMm` and per-zone moisture. The tool is `phase: '*'`, `readOnly: true`, paged at 25 (`grid.ts:80-92`). `input-schema-fallbacks.json` lists `get_grid_status` as an accepted tool key, so the dispatcher can name it.

**Runtime-probed.** Calling `gridSnapshotStatus` on an in-memory store returned `snapshotId: 1` and 18 per-layer entries for one field, each with `dirtyChunkIds: [0]` — snapshot ids and layer names are visible, values are not. `bun run farmbench smoke --seed 1` was **not** run (bun absent).

**Agent impact.** Under seed 1 the agent cannot answer "what is field N/P/K/pH/OM/spray deposit right now?" through tools; only moisture and a nightly checksum are readable. The declared inventory is effectively hidden.

**Fix.** Add a paginated `layerValues` block to `gridToolEntries[0].tool.invoke` (cursor over `LAYER_NAMES` × dirty chunks), and add `liveChecksum: gridLiveChecksum(context.gridWorld)` next to `checksum`.
