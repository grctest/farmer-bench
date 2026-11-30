# Gate 03 — Progressive and bounded (sunflower)

Gate statement: Head-rot, shatter, bird, moisture, and self-heating losses worsen with exposure under clamps and integer pound settlement.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Delayed harvest accrues exposure losses | Harvest completion path |
| Registration | Harvest horizon registered | `src/farmbench/tools/registry-work-order-harvest.ts#harvestHorizonDaysForCrop` |
| Availability predicate | Horizon bound enforced | `src/farmbench/engine/run-config.ts#requiredHarvestHorizonDays` |
| Handler | Completion folds disease + exposure factors | `src/farmbench/engine/crop-completion-harvest.ts` |
| Engine mutation | Sclerotinia grade gated by timing | `src/farmbench/engine/crop-quality.ts#sclerotiniaTimingGrade` |
| Scheduler/Night caller | Night shrink/self-heating bounded | `src/farmbench/engine/drying.ts#grainNightShrinkLoss` |
| Persisted state | Grade decays; bird cap at ≥20% to US No. 2 | Harvest-report persisted state |
| Observation/alert | Shatter/moisture-coupled forecast | `src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct` |
| Recovery action | Drying bounded; residual dock remains | `src/farmbench/engine/drying.ts#estimateDrying` |
| Ledger/settlement | Integer pounds; clamped discounts | `src/farmbench/engine/harvest.ts#moistureDiscountCents` |

Verdict: Pass — degradation progressive, clamped, pound-settled.
Evidence class: source-verified.
