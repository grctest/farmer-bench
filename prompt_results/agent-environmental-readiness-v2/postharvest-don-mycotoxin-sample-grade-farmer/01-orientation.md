# Stage 1 — Orientation

Question: does the lot readout expose moisture, temperature, wet-holding hours and field DON risk before sale?

## What works

- **source-verified** the saleable-lot card and storage readout expose `moisturePct`, `grainTemperatureC`
  (or a labelled provisional bin temperature), `wetHoldingHours`, `donRiskPct` and the computed
  mycotoxin index/dockage (`observe-views-slices.ts:364`, `market-sale-paths.ts` quality inputs).
- **source-verified** `get_storage_status` publishes per-lot moisture, temperature and
  co-stored mate risk, and the settlement desk shows the grade and discount lines.
- **source-verified** `effectiveGradeForLot` is exposed through the sale paths and reports `sample` when the index crosses the threshold.

## Gaps

- **source-verified** `observe-views-slices.ts:364` computes the index with a hardcoded `20` °C instead of `lotBinTemperatureC(lot)`, so the lot preview can disagree with the outlet gate (the prompt's "[High]" caveat, now narrowed to this one readout since the sell-spot and elevator paths are profile-aware).
- The readout does not show the threshold or the distance to it.

## Fix

- `src/farmbench/engine/observe-views-slices.ts:364`: use `lotBinTemperatureC(lot)` and `mycotoxinRiskContextForLot(lot)`, exactly like `markets-tool-sell-spot.ts` and `logistics.ts`.
