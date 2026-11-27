# Stage 1 — Orientation

## Question

Under `--seed 1`, does the agent see grid geometry, per-cell quality channels and the last closed day before it acts?

## Intended contract (docs)

`lat.md/spatial-internals.md#Cell kernels` (lines 7–11) says each cell carries six quality channels closed at Night into `q_day = prod Q_c^s_c`, with a zero-GDD fallback. `lat.md/spatial-realism.md#Grid truth` (lines 13–17) says rasters hold per-cell layers advanced on a fixed grid cadence in dirty chunks and that raster truth lives in the run-scoped grid world, not farm state. `lat.md/simulation.md#Phase clock` (lines 7–11) fixes when the four phases run and that Night is non-interactive. `lat.md/tool-catalog.md#Observation and memory` (line 11) names `observabilityToolEntries` as the telemetry-view group, and `lat.md/tools.md#Observations` (lines 19–24) says compact views expose farm truth without leaking internals.

## What works

- The public reads are reachable. `--seed 1` `realism_v1` cellM 10: `invokeTool(session, 'get_observation' | 'get_field_status' | 'get_grid_status')` all returned `ok/OK` (probe A).
- Geometry is visible. `get_grid_status` returned a grid row with keys `[fieldId, grid, liveGrid, activeOrders, dirtyZones]`; `grid` carries `cellM/widthCells/heightCells/chunkCells`, and `liveGrid` carries `cellM: 10`, a checksum, `moistureMm: 139.38` and `zoneMoistureMm.Z-01` — evidence the agent can see the raster exists and is live (probe A, opening).
- The browser can see per-field zone and soil data through `get_field_status` (`acres`, `soil`, `zoneCount`, `zones`) even though the run starts unplanted (probe A: `hasFieldCropStand: false`, `zoneCount: 1`, zone crop `null`).
- The Night transition is wired to a real tick: three `end_phase` advances moved the clock morning → afternoon → evening → night and produced three distinct `lastGridTickStats()` phases (probe C); a fourth advance returns the clock to morning with the Night stat recorded.

## What is broken or missing for an AI agent

- **No `lastNightClosed`.** `GridFieldEntry.lastNightClosed` is set only on a cropped Night close (`grid-tick.ts:732-735`) and is read only at restore (`967`). The `--seed 1` opening and every session probe returned `lastNightClosed: null`; the grid row has no such key (probe A, C, F). The agent cannot tell whether any cell was closed last night.
- **No quality channel or `q_day` readout.** Scans of `get_observation`, `get_field_status` and `get_grid_status` for `qDay|fieldQDay|qDayByZone|lastNightClosed` were all false (probe A, C). `liveGridSummary` (`observability.ts:411-448`) returns only `cellM`, `checksum`, `moistureMm`, `zoneMoistureMm`.
- **The checksum shown is not a `q_day` checksum.** `refreshChecksum` (`grid-tick.ts:360-368`) hashes `LAYER_NAMES` only; `qDay` is not in `LAYER_NAMES` (`layers.ts:36-55`). The `liveGrid.checksum` (e.g. `a9778d2b`) changes with moisture but says nothing about the close.
- **The opening has no crop**, so there is nothing to close yet; even after a zoned planting the field stays fallow to the grid (finding F2).

## Fix

1. Extend `liveGridSummary`/`getGridStatus` (`src/farmbench/tools/registry/observability.ts:411-538`) with `lastNightClosed`, `qDayByZone`, `fieldQDay` and a dedicated `qDayChecksum` computed over `field.qDay` (mirroring `io.ts#benchNightClose`'s `hashCells(field.grid, [field.qDay])`).
2. Add the same four fields to the `zones` rows of `get_field_status` (`observability.ts:150-267`) so a text-only agent can read closed quality without a separate grid call.
3. Add a compact `gridClose` view to `buildObservation` (`src/farmbench/engine/observe.ts`) with the last closed day and field `q_day`, so the close is visible in the daily briefing.

## Evidence citations

`src/farmbench/engine/spatial/grid-tick.ts#GridFieldEntry:125-144`, `#lastGridTickStats:166-168`, `#refreshChecksum:360-368`; `src/farmbench/engine/spatial/layers.ts#LAYER_NAMES:36-55`; `src/farmbench/tools/registry/observability.ts#liveGridSummary:411-448`, `#getGridStatus:450-538`; `--seed 1` probe A fields `orientation.*.scan`, `chronicle[2].gridTool`; probe C field `gridToolAfterNight`; probe F fields `obsQDayMentions: 0`, `gridToolQDayMentions: 0`.
