# Gate 03 — Progressive and bounded (oats)

Gate statement: Oats losses worsen with exposure under clamps and integer settlement, with no instant reset and no unbounded growth.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Delayed harvest accrues shatter/lodging exposure | Harvest work-order completion path |
| Registration | Harvest tool registered with horizon days | `src/farmbench/tools/registry-work-order-harvest.ts#harvestHorizonDaysForCrop` |
| Availability predicate | Required horizon days bound the window | `src/farmbench/engine/run-config.ts#requiredHarvestHorizonDays` |
| Handler | Harvest completion folds exposure losses | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | Drought priced on small-grain boot_anthesis Ky band | `src/farmbench/engine/yield.ts#etDeficitYieldFactor` |
| Scheduler/Night caller | Night shrink/spoilage accrues on wet lots | `src/farmbench/engine/drying.ts#grainNightShrinkLoss` |
| Persisted state | Grade decays via drying then storage-days grading | `src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying` |
| Observation/alert | Moisture-coupled loss forecast before cut | `src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct` |
| Recovery action | Drying bounded by estimate; residual damage remains | `src/farmbench/engine/drying.ts#estimateDrying` |
| Ledger/settlement | Integer bushels, clamped discounts | `src/farmbench/engine/harvest.ts#moistureDiscountCents` |

Verdict: Pass — degradation is progressive, clamped, and integer-settled.
Evidence class: source-verified.
