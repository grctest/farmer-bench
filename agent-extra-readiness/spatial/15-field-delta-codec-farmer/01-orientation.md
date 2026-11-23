# Stage 1 — Orientation

## Question

Under `--seed 1`, does the agent see snapshot ids, checksums and a replay path before it acts?

## Intended contract (docs)

`lat.md/spatial-realism.md#Grid snapshots:25-29` says grid state is persisted beside farm state so realism replay can restore rasters exactly, with a checksum. `lat.md/tool-catalog.md#Observation and memory:11` says the observability tool group exposes telemetry views. `lat.md/cli-and-operations.md#Replay and reporting:19-23` documents a replay surface over snapshots. The prompt lens requires `get_grid_status` to expose snapshot ids, layer, dirty-chunk ids and checksums so a codec mismatch or lost chunk is observable in a seeded run.

## What works

- `get_grid_status` (`src/farmbench/tools/registry/observability.ts#getGridStatus:450-538`) is registered (`order: 1.7`, phase `*`) and callable from a real session. `liveGridSummary` (`observability.ts:412-448`) returns a **checksum** for the field (`entry.checksum`, the FNV digest over all rasters via `io.ts#snapshotGrid:71-75`) plus `cellM`, whole-field `moistureMm`, and per-zone means.
- `--seed 1` probe (`p15-persist.ts`) on a realism session: `get_grid_status` → `code: "OK"`, `liveGrid: { cellM: 5, checksum: "d83b6e63", moistureMm: 139.384…, zoneMoistureMm: { "Z-01": 139.384… } }`. So a checksum **is** visible before the agent acts, and it is seeded/reproducible.

## What is broken or missing for an AI agent

- **No snapshot id.** Probe: `hasSnapshotId: false`. The tool returns `grids[]` with keys `[activeOrders, dirtyZones, fieldId, grid, liveGrid]`. A repo-wide grep over `src/farmbench/tools/registry/*.ts` finds no tool exposing `snapshotId` / `snapshot_id`; the only `replay` hits are unrelated variable-rate idempotency logic. An agent cannot name, cite, or stop/replay a persisted grid record.
- **No layer identifier.** Probe: `hasLayer: false`. `liveGrid` reports a mean moisture, not a layer name or per-layer digest; there is no way to tell whether `grid-chunk-delta-v1` was built over `moistureMm` versus any of the 18 layers in the record.
- **No dirty-chunk ids.** Probe: `hasDirtyChunkIds: false`. `dirtyZones` (observability.ts:493-506) is derived from *work-order zone progress*, not `DirtyChunks.dirtyList()` (`grid.ts:240-247`). A lost or mis-encoded chunk is invisible.
- **No replay path.** No tool or observation field tells the agent that grid records exist, how to restore them, or that replay ignores them. `get_grid_status` describes "work-order coverage", not persistence.
- The checksum is conditional: `liveGridSummary` returns `null` when `context.gridWorld`, `context.seed`, or `context.rollupCache` is absent (`observability.ts:416-422`), so direct/harness calls see no checksum at all.

## Fix

1. Extend `get_grid_status` data (observability.ts:507-524) with `snapshotId`, `layers` (names + per-layer checksums), `dirtyChunks: entry.dirty.dirtyList()`, and `replay: { recordKind, path }`, sourced from the live session's durable snapshot id and grid entry.
2. Publish a read-only `get_grid_snapshots` tool (or add a `grid` slice to `src/farmbench/engine/observe.ts#buildObservation`) exposing the newest `grid_snapshot` row's `snapshot_id`, `field_id`, `seed`, `record_hash`, and codec `kind`.
3. Add a regression probe asserting a `--seed 1` session's observation contains a snapshot id, layer, dirty chunks and checksum before the first mutation.

## Evidence citations

`src/farmbench/tools/registry/observability.ts#liveGridSummary:412-448`, `#getGridStatus:450-538`; `src/farmbench/engine/spatial/grid.ts#DirtyChunks.dirtyList:240-247`; probe `p15-persist.ts` (`orientation` object); `lat.md/tool-catalog.md#Observation and memory:11`; `lat.md/spatial-realism.md#Grid snapshots:25-29`.
