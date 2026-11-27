# 2 — Proportional mapping

70/30 acreage maps to 566/243 full-width rows via largest-remainder rounding — proportional, not an even split.

- `[SOURCE]` `src/farmbench/engine/spatial/grid-tick.ts#zoneStripsForField:316-367`: clamps each zone acreage to `[0, fieldAcres]`, computes `weightTotal`, `usableRows = min(grid.rows, floor(grid.rows * weightTotal / fieldAcres))`, exact shares `usableRows * weight / weightTotal`, floors them, then distributes the leftover rows to the largest fractional remainders (`:336-354`). Each zone gets one full-width strip `{startRow, startCol:0, rows, cols:grid.cols}` (`:360-363`).
- `[PROBE]` On 809 rows, zones 70/30 acres of 100: `Z1 [{startRow:0, rows:566, cols:200}]`, `Z2 [{startRow:566, rows:243, cols:200}]`. Exact shares 566.3/242.7 → floors 566/242, one leftover row goes to Z2 (largest remainder 0.7) → 566/243. Sum 809, no overlap, no gap.
- `[SOURCE]` `lat.md/spatial-realism.md#Field zones:13` describes largest-remainder rounding; the probe matches.
- `[SOURCE]` `closeNightChunks:700-723` caches the resulting per-zone cell index lists keyed by `zone.id:acres` signature, rebuilt only when that signature changes.

**Works:** proportional, deterministic, overlap-free strips. **Broken for an agent:** no tool exposes the computed row counts, so it cannot verify weighting. **Fix:** publish `strips` in `get_grid_status` (stage 1 fix).
