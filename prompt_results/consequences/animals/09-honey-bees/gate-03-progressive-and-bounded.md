# Gate 3 - Progressive and bounded

Mite growth, starvation, queenless decline and winter loss must worsen under explicit clamps.

| Trace item | Evidence |
|---|---|
| Public tool | `manage_bees` treat/feed; Night settlement. |
| Handler | `updateColony` (bees.ts:418-447); `settleApiaryWinterAndStorage` (bees-winter-storage.ts:72-88). |
| Progressive rules | Mite growth scales with `healthFeedback = max(0.15, 1-health/100)` (bees.ts:432-439); health debit only above `MITE_HEALTH_DEBIT_THRESHOLD = 0.5` (bees-mite-constants.ts:4); seasonal mite pressure via `varroaSeasonFactor` (apiary-quality.ts:93-104). Starvation debits bounded by `WINTER_STARVATION_GRACE_TICKS = 28` (bees.ts:68-71; bees-winter-storage.ts:77-88). Dearth debits bounded by `FORAGE_DEARTH_GRACE_TICKS` (apiary-gates.ts:25-28). |
| Bounds | `miteLevel` clamped to 1 (bees.ts:436-439); health clamped 0..100 (440-446); population floored at 0 (422-425). |

## Verdict: Fully functional
Mite damage is a thresholded per-tick debit with a season curve, starvation is grace-bounded and
settled at winter assessment, and all values are explicitly clamped. No instant reset was found.
