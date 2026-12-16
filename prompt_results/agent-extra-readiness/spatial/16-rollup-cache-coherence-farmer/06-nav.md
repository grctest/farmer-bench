# Stage 6 — NAV

Question: does field quality reach scoring so the quality change is visible in NAV, not only in `data`?

## What works

- **source-verified** `qDayByZone`/`fieldQDay` are persisted into `state.gridQuality` at the Night close (`grid-tick.ts:1421,1608-1650`), and `realism/zone-nav.ts#zoneCropValues` scales each zone stand's value by its zone qDay before `scoring.ts#cropAssetValues` adds it to NAV (`zone-nav.ts:34-50`; `scoring.ts:1460-1480`).
- **source-verified** the NAV breakdown reconciles against the published total (`assertNavBreakdownReconciles`, scoring.ts:1449-1460).
- **source-verified** the grid quality factor also feeds crop quality via `gridQualityFactorFor`.

## Gaps

- A quality change that happens in the raster but is never closed into `qDay` (e.g. a Night zone delta with no dirty close) would not reach NAV; that is the stage 3 seam. The memo is not the mechanism that keeps NAV honest - the persisted qDay is.

## Fix

- None beyond stage 3.
