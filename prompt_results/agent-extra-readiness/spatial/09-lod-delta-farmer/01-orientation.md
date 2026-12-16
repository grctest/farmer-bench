# Stage 1 — Orientation

Question: under `--seed 1`, does the agent see the chosen cellM and any LOD downgrade warning in its morning briefing?

## What works

- **source-verified** the chosen `cellM` is stored on `GridFieldEntry` and reported by the grid status tool (`tools/registry/grid.ts:100-115`, `cellM: entry.cellM`) and by `get_zone_detail` geometry.
- **source-verified** a degraded decision stores `lodWarning` on the entry (`grid-tick.ts:728`) and pushes a `GRID_LOD_DOWNGRADE` notice into state notices with the stable id `NOTICE-GRID-LOD-<fieldId>` (`:1541-1558`), which the observation publishes.
- **source-verified** the notice is deduped against existing state notices, so it is emitted once, and the LOD warning is restored with the entry (`:1921-1922`).

## Gaps

- `entry.lodWarned` is set on emission but never read to suppress or shape anything (only set/restored), so it is dead state.
- The warning reaches the general notice stream, not a dedicated morning-briefing block; ordering depends on notice order.

## Fix

- Use `lodWarned` in the guard instead of scanning notices, or drop it; and put the LOD line in the briefing section explicitly.
