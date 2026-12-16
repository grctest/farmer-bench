# Stage 7 — Live caller

Question: do Night close and zone means actually consume the strips?

## What works

- **source-verified** `zoneStripsForField` is called by `closeNightChunks` when it builds the per-zone cell index cache (`grid-tick.ts:1298-1299`), and the same zone cell lists feed the qDay rollup (`qDayRollup`, :1421) and the burn receipt (`burnReceiptForZones`, :1325).
- **source-verified** `closeNightChunks` is called from `applyGridTickToState` on Night ticks for cropped fields (`grid-tick.ts:1585-1601`), which the agronomy tick invokes (`agronomy.ts:2261`).
- **source-verified** `liveGridSummary` (grid tool) also calls `zoneStripsForField` for its published strips (`tools/registry/grid.ts:78-92`), and `spatial/io.ts#headlandMask` can consume strips.

## Gaps

- The zone strips are the grid-world authority, but the coverage/settlement path uses `coverageColumnSlices` instead (stage 8).

## Fix

- Unify (stage 8).
