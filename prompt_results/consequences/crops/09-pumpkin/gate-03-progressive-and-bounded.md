# Gate 3 — Progressive and bounded

Frost/chilling injury, rot and holding decay for pumpkin must worsen with elapsed exposure under explicit clamps and integer pounds.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `hold_produce` records hours/T/RH; delayed harvest extends field exposure | `tools/registry/storage.ts#hold_produce` |
| Registration/availability predicate | Holding math clamps all inputs; hours accumulate from persisted stamps | `engine/crop-quality.ts#produceHoldingLoss` |
| Handler | Harvest overlay folds delay and stand damage into quantity/value factors | `engine/crop-quality.ts#harvestQualityOverlay` |
| Engine mutation | Base loss scales with hours/window (0.22 cap share) plus chill/heat/dry/wet terms, clamped to 0.85 | `engine/crop-quality.ts#produceHoldingLoss` |
| Scheduler/Night caller | Night holding and postharvest passes decay graded lots against dated shelf life | `engine/market-system.ts`, `engine/postharvest.ts#POSTHARVEST_GRADED_SHELF_LIFE_DAYS` |
| Persisted state | `storageLossPct` grows on the lot; `postharvestProduceGrade` steps A→B at 0.10, B→C at 0.25 | `engine/postharvest.ts#postharvestProduceGrade` |
| Observation/alert | Shelf-life and holding alerts disclose progression before the lot is worthless | `engine/observe-alerts.ts#postharvestAlerts` |
| Recovery action | Re-cool and timely sale arrest decay but do not reverse accrued loss | `engine/drying.ts#estimateDrying` |
| Buyer/disposal gate | `settledLotPriceCents` prices the decayed grade identically at every outlet | `engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | Integer-cent settlement on pound quantities; no fractional-pound mint | `engine/elevator.ts#buildSettlementTicket`, `engine/scoring.ts#computeNav` |

Progression is live and bounded: the 168–336 h catalog window drives the base rate, chill injury adds up to 0.30 scaled by time, heat up to 0.35, and the total clamps at 0.85 with grade steps to `chilled`/`rotted`.

**MISSING — no bruise-progression clock:** rough handling has no exposure accumulator; bruise reaches the lot only through recorded holding conditions or generic loss, so a bruised-but-cool lot shows no worsening curve. F-PK-01.

Verdict: Partially functional. Evidence class: source-verified.
