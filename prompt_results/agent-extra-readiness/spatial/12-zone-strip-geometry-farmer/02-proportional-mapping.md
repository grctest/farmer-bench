# Stage 2 — Proportional mapping

Question: with zones of 70/30 acres, do strip row counts track the acreage shares rather than splitting cells evenly?

## What the source shows

`zoneStripsForField` (`src/farmbench/engine/spatial/grid-tick.ts:376-432`):

- `weights` are zone acres clamped to `[0, fieldAcres]` (`grid-tick.ts:383-387`);
- `usableRows = min(grid.rows, floor(grid.rows × Σweights / fieldAcres))` (`grid-tick.ts:394-400`);
- `exact = usableRows × weight / Σweights`, floor then largest-remainder distribution by fractional part, ties by zone index (`grid-tick.ts:401-419`);
- rows are assigned sequentially in zone order (`grid-tick.ts:420-430`).

For 70/30 with full coverage this yields rows proportional to 70/30 (e.g. 566/243 of 809), not an even split. The arithmetic is correct and deterministic.

## The axis mismatch

The apportionment is over **rows** (`field.grid.rows`), producing full-width horizontal bands (`cols: field.grid.cols`). The work-order/coverage model is the opposite: `coverageColumnSlices` explicitly implements "zones split width, share length" and assigns each zone a **column** range (`src/farmbench/engine/scheduler/work-orders.ts:974-1003`), and `zoneStepPolygon`/`rasterizeOrderCoverage` work those columns (`work-orders.ts:1012-1084`). `ZoneState.stripWidthM` (`src/farmbench/engine/crop-zones.ts:244-260`) describes width strips.

So a 70/30 field is top/bottom in the quality rollups and left/right in the work orders: same shares, different cells.

## Verdict

**PASS for proportionality by share, FAIL for geometry.** Row counts track acreage, but on the wrong axis relative to the rest of the spatial engine.
