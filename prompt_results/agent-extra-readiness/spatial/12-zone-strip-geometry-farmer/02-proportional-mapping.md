# Stage 2 — Proportional mapping

`src/farmbench/engine/spatial/grid-tick.ts#zoneStripsForField:316-367` apportions full-width horizontal bands by clamped acreage weights (`:323-328`), converts to usable rows with `floor(grid.rows * weightTotal / fieldAcres)` (`:329-335`), then uses largest-remainder rounding (`:336-354`). `[SOURCE]`

## `--seed 1` probe [RUNTIME]

On a 100×100 grid with zones 70/30 acres: `Z70: [{startRow:0, rows:70, cols:100}]`, `Z30: [{startRow:70, rows:30, cols:100}]` — row counts track acreage shares, not an even split. Strips are contiguous, non-overlapping and cover rows 0..99 exactly once.

## Verdict

PASS — proportional mapping matches `lat.md/spatial-realism.md#Field zones:13` (largest-remainder rounding).
