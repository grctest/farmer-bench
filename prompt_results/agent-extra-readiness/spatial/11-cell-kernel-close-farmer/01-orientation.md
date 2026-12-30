# Stage 1 — Orientation

**Question:** under `--seed 1`, does the agent see grid geometry, per-cell quality channels and the last closed day before it acts?

## What the docs promise

- `lat.md/spatial-realism.md#Grid truth`: rasters hold per-cell layers (including six q-channels) plus running-day accumulators closed to `q_day` at Night; `q_day` reaches scoring through `gridQualityFactorFor`.
- `lat.md/spatial-internals.md#Cell kernels`: the day-close contract is product-of-quality sensitivities with a zero-GDD thermal fallback.

## What the code does (source-verified)

- **Geometry is exposed.** `get_grid_status` (`src/farmbench/tools/registry/grid.ts:139`) returns, per field, `grid` = the persisted `gridRef` (`cellM`, `widthCells`, `heightCells`, `chunkCells`) and `strips` (per-zone row strips + headland rows).
- **Live telemetry is exposed only after the first grid tick.** `liveGridSummary` (`grid.ts:49-135`) returns `null` when the field has no `GridFieldEntry` yet; the entry is allocated by `ensureFieldGrid` inside the first `applyGridTickToState` call (`src/farmbench/engine/spatial/grid-tick.ts:1610`).
- **The live summary carries:** `cellM`, archive `checksum`, `liveChecksum`, whole-grid `moistureMm`, `zoneMoistureMm`, `lastNightClosed` (`grid.ts:105`), and `lod { phase, dirtyBefore, dirtyClosed, fieldQDay, qDayByZone, tickChecksum }` (`grid.ts:116-122`), plus rollup-cache telemetry.
- **The last closed day** is `entry.lastNightClosed` (`grid-tick.ts:181`), set only in the cropped-field Night branch (`grid-tick.ts:1735`). A fallow field never gets one.
- **Per-cell quality channels are not exposed by any tool.** No registry tool reads `qWater`/`qNutrient`/`qThermal`/`qPest`/`qPhysical`/`qManagement` or `GridFieldEntry.lastDayClose` (rg search: zero hits in `src/farmbench/tools/`). `get_field_status` has no `gridQuality`/`qDay` field.
- **`get_grid_status` shows the field/zone `q_day` rollup** (`lod.fieldQDay`, `lod.qDayByZone`) but those are taken from `lastGridTickStats()`, which is called without the session's grid world (`grid.ts:97`) — a cross-world read risk (F-02).

## Runtime evidence (`--seed 1`, probe P3)

- Before the first tick: `get_grid_status` returned F-001 geometry `{cellM:1, widthCells:200, heightCells:809, chunkCells:64}` and `liveGrid: null`.
- After the morning tick: `liveGrid` appeared with `lastNightClosed: null`, `lod.phase: "morning"`, `fieldQDay: 1`, `qDayByZone: {}`.
- After the full day: `lod.phase: "night"`, `dirtyClosed: 0`, `lastNightClosed: null` (fallow day-1 field, so no close was expected).

## Status

- Evidence class: `source-verified` + `runtime-probed`.
- **Works:** the agent sees grid geometry and (after the first tick) live grid telemetry, zone moisture, and — once a cropped field closes a night — `lastNightClosed` and the `q_day` rollup.
- **Gaps:** (1) no tool exposes per-cell or per-channel quality; (2) the day-close receipt (channel means, zero-GDD flag) is never surfaced; (3) `lastNightClosed` is `null` until a crop exists and a Night close runs; (4) `get_grid_status` reads global tick stats rather than the session's world.

**Fix:** add a compact `dayClose` block (`cellsClosed`, `zeroGdd`, `thermalFallbackCells`, channel means) and per-zone channel means to `liveGridSummary`, and pass `context.gridWorld` into `lastGridTickStats`.
