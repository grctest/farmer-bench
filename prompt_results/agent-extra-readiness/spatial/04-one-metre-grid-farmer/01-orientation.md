# Stage 1 — Orientation

Question: under `--seed 1`, does the agent see whether a grid exists, its cell size and its ruleset gating before relying on cell data?

## What works [source-verified]

- `get_grid_status` (`src/farmbench/tools/registry/grid.ts:78-146`) lists every field with a `grid` ref (`cellM`, `widthCells`, `heightCells`, `chunkCells`), a `liveGridSummary` (`:39-75`) and active order dirty-zone ids.
- `get_zone_detail` (`tools/registry/observability.ts:1133-1183`) publishes `grid: { cellM, widthCells, heightCells, totalCells }` for zoned fields.
- `README.md#Rulesets` and `lat.md/architecture.md#Rulesets and comparability` state that `realism_v1` enables 1 m grid truth and `standard` uses `cellM: 10` with grid off.

## Runtime probe [runtime-probed]

`state.ts`: `gridTickEnabled(standard) = false`; `gridTickEnabled(realism_v1) = true` with one field carrying `gridRef.cellM = 1`, `zones` and `zoneSoils`.

## What is broken or missing

- No tool publishes `rulesetId` or `lodDegraded` alongside the grid ref; an agent must infer gating from `gridRef !== undefined`.
- `liveGridSummary` returns `null` when the tool context lacks `gridWorld`, `seed` or `rollupCache` (`grid.ts:43-49`), so a fresh session may see the grid ref but no live rasters.
- `buildObservation` has no grid-availability view.

## Fix

Add `rulesetId`, `gridTickEnabled`, `lodDegraded` and `lastNightClosed` to `get_grid_status` rows and to `buildObservation`; make `liveGridSummary` degrade to a documented `unavailable: reason` object rather than `null`.
