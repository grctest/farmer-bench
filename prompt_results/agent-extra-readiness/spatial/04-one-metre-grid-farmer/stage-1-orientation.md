# Stage 1 — Orientation

Question: under `--seed 1`, does the agent see whether a grid exists, its cell size and its ruleset gating before it relies on cell data?

## What works

- `get_grid_status` (`src/farmbench/tools/registry/grid.ts#gridToolEntries`, order 1.7, `*`) reports `cellM`, checksums, moisture means, LOD ladder/degraded/warning, cells/chunks, dirty counts, `qDayByZone`, zone strips and headland rows per field.
- `get_zone_detail` (`src/farmbench/tools/registry/observability.ts#getZoneDetail`) reports the grid summary (`cellM`, `widthCells`, `heightCells`, `totalCells`) per zone.
- `get_field_status` reports zone acres, crop, yield potential and progress.
- LOD downgrades produce a `GRID_LOD_DOWNGRADE` notice in the Morning briefing (`grid-tick.ts:1170-1195` → `buildObservation`).
- Ruleset gating: there is one ruleset, `realism_v1` (`lat.md/architecture.md#Rulesets and comparability`); `gridTickEnabled` requires a field with `gridRef` and `zones` (`grid-tick.ts:344-350`), and opening fields always carry both (`scenario.ts:724-725`).

## What is missing

- Coverage degradation is not shown in `get_grid_status`; the agent sees LOD degradation but not the work-order mask fallback there. The fallback rides the scheduler effect stream as a notice instead (`scheduler/index.ts:1112-1123`).
- The agent cannot see `spatial.gridEnabled`/`zonesEnabled` effects, because those flags have no consumer (see findings).

## Assessment

Orientation is good for geometry and LOD, weaker for coverage degradation. The agent can tell a grid exists and how coarse it is.

Runtime behavior: **not re-probed**.
