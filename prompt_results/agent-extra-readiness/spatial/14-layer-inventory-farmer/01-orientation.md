# Stage 1 — Orientation

**Question:** under `--seed 1`, does the agent see the declared layer and quality-channel
inventory before it acts, with enough fidelity to notice a missing or frozen layer?

## Contract (docs)

- `lat.md/spatial-realism.md#Grid truth` (line 21): `LAYER_NAMES` plus `QUALITY_CHANNELS`
  "name the tracked fields"; line 23 enumerates 18 SoA layers and six running-day
  accumulators closed to `q_day` at Night only.
- `lat.md/tool-plumbing.md#Grid observability tool` (lines 95–107): `get_grid_status` is the
  single grid entry (order 1.7), read-only, phase `'*'`, geometry-only rows with a 25-row
  cap "so an agent cannot reconstruct the full raster through paging".
- `lat.md/tools.md#Agent tools` (line 7): tools are the sole mutation path; `TOOL_REGISTRY`
  is the immutable superset and `providerVisibleTools()` hides only placeholders.

## What works (source-verified)

- The inventory constants are published in source: `src/farmbench/engine/spatial/layers.ts`
  `LAYER_NAMES` (18 names, lines 35–54), `QUALITY_CHANNELS` (6, 22–29), `QUALITY_LAYER`
  (60–67), `LAYER_UNITS` (70–89) and `DEFAULT_ADVANCED_LAYERS` (10, 98–109). These give a
  complete, unit-tagged name list and mark which layers the default tick advances.
- `get_grid_status` is really reachable by an agent: `src/farmbench/tools/registry/grid.ts`
  `gridToolEntries` (134–257) is spread into `TOOL_REGISTRY` at
  `src/farmbench/tools/registry.ts:135`; it has no `placeholder: true`, so
  `providerVisibleTools()` (registry.ts:963, 968) exposes it. Dispatcher builds a tool
  context carrying `gridWorld`, `seed`, `rollupCache`, `db` and `runId` at
  `src/farmbench/runner/dispatcher.ts#invokeToolCore:1537–1554`, so `liveGridSummary` is
  non-null in a normal session.

## What is broken or missing for an AI agent

- **H1.** The reachable tool does not return the inventory's values. `liveGridSummary`
  (`grid.ts:49–132`) returns geometry, `checksum`, `liveChecksum`, one whole-field moisture
  mean, per-zone moisture means, `lastNightClosed`, LOD stats, `fieldQDay`/`qDayByZone`
  and cache/strip metadata. It returns **no per-layer mean for the other 17 layers** and
  **no per-channel value for the six quality channels**, even though
  `closeNightChunks` already computes `lastDayClose.channels` means
  (`grid-tick.ts:1493–1496`) and stores them on the entry. `snapshotLayers`
  (`grid.ts:231–240`, backed by `persistence/grid-snapshots.ts#gridSnapshotStatus:133–158`)
  reports only a layer name, a delta checksum and dirty chunk ids — not values.
  **Live-caller chain:** `TOOL_REGISTRY` → `gridToolEntries[0].invoke` (`grid.ts:145`) →
  `liveGridSummary` (`grid.ts:217`) → `gridEntryFor` / `cachedZoneMean`; destination
  `paginate` (`grid.ts:243`).
- **M1.** The tool description (`grid.ts:143–144`) promises "cells page at 25", but the
  handler pages **fields**: `rows = fields.map(...)` (`grid.ts:187–242`) then
  `paginate(rows, cursor, limit)` (`grid.ts:243`). An agent paging for cells never sees a
  cell record, and there is no layer/channel paged block at all.
- Orientation therefore satisfies "see the names" only indirectly (the agent can see
  names in `snapshotLayers` when a store is attached); it fails "see the values" and
  fails the prompt's requirement that a missing layer be observable in a seeded run.

## How to fix

1. Extend `liveGridSummary` with a bounded, paged `layers` block: for each `LAYER_NAMES`
   entry emit `{ name, unit: LAYER_UNITS[name], fieldMean: fieldMean(entry.field, name),
   zoneMeans: cachedZoneMean(...), advancing: DEFAULT_ADVANCED_LAYERS.includes(name) }`.
   Reuse `zoneStripsForField` already computed at `grid.ts:68`. Cap at 25 names per page
   and expose a `layerCursor`/`layerLimit` pair; never emit raw rasters.
2. Add a `channels` block from `entry.lastDayClose.channels` (six means) plus a label that
   running-day accumulators are the settlement path while the `q*` rasters are the
   opt-in mirror.
3. Correct the description to "fields and layer rows page at 25" (M1), or implement an
   explicit `detail:'cells'` mode with a bounded `cellIndex` cursor returning the 18
   scalar values for one cell.

## Evidence

All items source-verified; no runtime probe (operator constraint). Full chains and fixes
in [findings-and-fixes.md](findings-and-fixes.md#h1-high-layer-and-channel-values-are-not-agent-observable).
