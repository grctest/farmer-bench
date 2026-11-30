# Gate 08 — Valued and refused correctly

Downgraded grade, frost loss, stressed herd, and damaged structures price through the same sale and insurance gates; no caller label recovers premium value.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Sale tools settle from persisted grade/condition, never caller labels | `src/farmbench/tools/registry/markets.ts` (uses `effectiveGradeForLot`), `src/farmbench/tools/registry/logistics.ts` |
| Registration/availability predicate | Quotes derive server-side from machine/grade state | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Handler | Sale handlers apply canonical grade discounts deterministically | `src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents`, `src/farmbench/engine/grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS` |
| Engine mutation | Harvest grade folds frost, rotation, and quality loss into one grade | `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop`, `src/farmbench/engine/crop-quality.ts#applyRootFrostExposure` |
| Scheduler/Night caller | No scheduler path relabels grade or clears withdrawal/hold flags | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `src/farmbench/engine/livestock-sale-gate.ts#livestockLotWithdrawalBlock` |
| Persisted state | Post-dry effective grade and frost exposure persist on the lot | `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `src/farmbench/engine/crop-quality.ts#rootFrostExposureLossPct` |
| Observation/alert | Insurance and sale-status reads report the same discounted truth | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` |
| Recovery action | Paid recovery reduces loss but cannot restore the pre-damage grade | `src/farmbench/engine/drying.ts#estimateDrying`, `src/farmbench/engine/shop.ts#completeRepairJob` |
| Buyer/disposal gate | Withdrawn, blocked, or out-of-condition output is refused or discounted | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `src/farmbench/engine/food-safety.ts#herdWithdrawalActive` |
| Ledger/NAV settlement | Discounted proceeds and write-downs post once into NAV | `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |

Verdict: **Fully functional**

Evidence class: source-verified
