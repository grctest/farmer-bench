# Stage 1 — Orientation

Question: under realism, does the agent see grid weather state and any LOD downgrade notice before acting?

## What works [source-verified]

- `get_grid_status` (`src/farmbench/tools/registry/grid.ts:78-146`) publishes field `grid` ref (`cellM`, `widthCells`, `heightCells`, `chunkCells`), `liveGridSummary` (`:39-75`: `cellM`, checksum, moisture mean, per-zone moisture mean) and active order dirty-zone ids.
- LOD downgrades are notices: `grid-tick.ts#applyGridTickToState:836-849` emits `GRID_LOD_DOWNGRADE` (`#GRID_LOD_NOTICE_CODE:124`) once per field into `state.notices`, readable via `get_notices` (`tools/registry/observe.ts`, `lat.md/tool-catalog.md#Observation and memory`). `lat.md/spatial-internals.md#Level of detail` promises a non-silent downgrade.
- `gridTickEnabled(standard) = false` and `gridTickEnabled(realism_v1) = true` [runtime-probed in `state.ts`], so the agent can infer ruleset gating from field `gridRef` presence.

## What is broken or missing

- No tool exposes `qDay`, `qDayByZone`, `nutrientQByZone`, per-cell temp/precip deltas or hail swath intensity; grep for `gridQuality` / `qDayByZone` under `src/farmbench/tools/` returned zero matches.
- `liveGridSummary` returns `null` unless the tool context carries `gridWorld`, `seed` and `rollupCache` (`grid.ts:43-49`), so a session without those sees no live grid state at all.
- `buildObservation` does not carry a grid-weather view.

## Fix

Add `qDay`, `qDayByZone`, `nutrientQByZone`, `lodDegraded`, `lastNightClosed` and per-zone weather means (moisture already present) to `liveGridSummary`, and project them into `buildObservation`. Keep the `GRID_LOD_DOWNGRADE` notice but add the chosen `cellM` to its message.
