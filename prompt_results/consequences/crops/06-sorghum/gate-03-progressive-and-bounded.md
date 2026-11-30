# Gate 03 — Progressive and bounded (sorghum)

Gate statement: Frost, drought (explicit 0.65 curve), disease, moisture, and spoilage losses worsen with exposure under clamps and integer settlement.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Delayed Oct harvest accrues frost/shatter exposure | Harvest completion path |
| Registration | Harvest horizon registered | `src/farmbench/tools/registry-work-order-harvest.ts#harvestHorizonDaysForCrop` |
| Availability predicate | Horizon bound enforced | `src/farmbench/engine/run-config.ts#requiredHarvestHorizonDays` |
| Handler | Completion folds exposure losses | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | Drought loss flatter than corn via explicit 0.65 | `src/farmbench/engine/yield.ts#etDeficitYieldFactor` |
| Scheduler/Night caller | Night shrink/spoilage bounded | `src/farmbench/engine/drying.ts#grainNightShrinkLoss` |
| Persisted state | Grade decays with drying/storage days | `src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying` |
| Observation/alert | Moisture-coupled loss forecast | `src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct` |
| Recovery action | Drying bounded; residual dock remains | `src/farmbench/engine/drying.ts#estimateDrying` |
| Ledger/settlement | Integer bushels; clamped discounts | `src/farmbench/engine/harvest.ts#moistureDiscountCents` |

Verdict: Pass — explicit-curve drought and exposure losses are progressive and bounded.
Evidence class: source-verified.
