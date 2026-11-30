# Gate 03 — Progressive and bounded

Repeated omission worsens state under published clamps; a single later action cannot erase accumulated debt.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public action | Repeated skips re-enter Night fold | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| Schema | Task history window is bounded | `src/farmbench/engine/care.ts#MAX_CARE_TASK_RECORDS` |
| Registration | Same-tick double claim detected | `src/farmbench/engine/care.ts#careTaskClaimedThisTick` |
| Handler | Same-day double claim detected | `src/farmbench/engine/care.ts#careTaskClaimedThisDay` |
| Engine mutation | Milk yield capped by missed sessions | `src/farmbench/engine/dairy-operations.ts#missedMilkingFactor` |
| Scheduler caller | Wear and hazard grow with overdue hours | `src/farmbench/engine/machinery.ts#breakdownHazard` |
| Persisted state | Overdue service debt persists on machine | `src/farmbench/engine/machinery.ts#machineServiceOverdue` |
| Observation | Falling condition trend disclosed | `src/farmbench/engine/livestock-reserves.ts#conditionTrendIsFalling` |
| Buyer gate | Milk grade worsens on persisted inputs | `src/farmbench/engine/dairy-operations.ts#milkGrade` |
| Settlement | Mortality posts integer head loss once | `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` |

Verdict: Pass. Evidence class: source-verified.
