# Stage 1 — Orientation

Question: under `--seed 1`, does `get_field_status` or observation expose per-cell nutrient/spray state and `cellM`?

## What works [source-verified]

- `get_grid_status` (`src/farmbench/tools/registry/grid.ts:78-146`) publishes each field's `grid` ref (`cellM`, `cols/rows`, `chunkCells`) and a `liveGridSummary` (`:39-75`) with `cellM`, raster `checksum`, field `moistureMm` and per-zone `zoneMoistureMm` through the rollup cache.
- `get_zone_detail` (`src/farmbench/tools/registry/observability.ts:1074-1189`) publishes zone `acres`, crop, pest/disease, prescriptions and a `grid` sub-object with `cellM`, `widthCells`, `heightCells`, `totalCells`, plus paginated synthetic `cells` rows.
- `get_field_status` (`observability.ts:435`) and `buildObservation` (`src/farmbench/engine/observe.ts`) cover field-level soil/crop state.

## What is broken or missing [source-verified]

- `liveGridSummary` publishes **no** per-cell N/P/K, burn factor, spray damage, `qDay` or `lodDegraded` field (`grid.ts:69-74`). `gridQuality` state (qDay, qDayByZone, nutrientQByZone) has **no tool consumer**: a repo-wide grep for `gridQuality|qDayByZone|nutrientQByZone` under `src/farmbench/tools/` returned zero matches.
- `buildObservation` does not project `gridQuality` either, so the agent cannot watch burn/spray-damage flags as the persona requires.
- `get_zone_detail`'s `cells` rows are derived from a synthetic index list (`observability.ts:1144-1147`), not from live raster values.

## Fix

Extend `liveGridSummary` with `qDay`, `qDayByZone`, `nutrientQByZone`, `lodDegraded`, `lastNightClosed`, per-zone N/P/K means (via `cachedZoneMean`) and burn-flag counts; add a read-only `get_spatial_health` tool and project the same fields into `buildObservation`. Document in `lat.md/tool-catalog.md#Observation and memory`.
