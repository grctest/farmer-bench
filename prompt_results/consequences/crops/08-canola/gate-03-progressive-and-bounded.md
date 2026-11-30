# Gate 03 — Progressive and bounded (canola)

Gate statement: Crust/stand, shatter, moisture, and self-heating losses worsen with exposure under clamps and integer settlement.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Delayed harvest accrues dedicated shatter share | Harvest completion path |
| Registration | Harvest horizon registered | `src/farmbench/tools/registry-work-order-harvest.ts#harvestHorizonDaysForCrop` |
| Availability predicate | Horizon bound enforced | `src/farmbench/engine/run-config.ts#requiredHarvestHorizonDays` |
| Handler | Completion folds shatter + exposure factors | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | Dedicated canola shatter curve, not generic-only | `src/farmbench/engine/crop-quality.ts#canolaShatterPct` |
| Scheduler/Night caller | Night shrink/self-heating bounded | `src/farmbench/engine/drying.ts#grainNightShrinkLoss` |
| Persisted state | Grade decays with drying/storage days | `src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying` |
| Observation/alert | Shatter-risk alert from same curve | `canolaShatterPct` alert call site in observe-alerts |
| Recovery action | Drying bounded; residual dock remains | `src/farmbench/engine/drying.ts#estimateDrying` |
| Ledger/settlement | Integer units; clamped discounts | `src/farmbench/engine/harvest.ts#moistureDiscountCents` |

Verdict: Pass — dedicated shatter + storage curves progressive and bounded.
Evidence class: source-verified.
