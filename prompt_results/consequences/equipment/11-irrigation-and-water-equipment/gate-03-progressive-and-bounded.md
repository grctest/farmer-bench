# Gate 3 — Progressive and bounded (irrigation/water)

Water deficit/excess, drought, freeze/burst, wear and debt worsen with elapsed time and repeated exposure under explicit clamps and integer settlement.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Repeatedly skipped irrigation in a drought window; over-watering to saturation; missed winterization deadline; deferred pump service | `src/farmbench/engine/water-rights.ts#droughtSeverityForState`, `#winterisationStatus` |
| Registration/availability predicate | `WINTERISATION_DEADLINE_DAY` (day 280); `WINTERISATION_COST_CENTS`; `TANK_TEMP_SAFE_MAX_C` analogue clamps; well/right capacity caps; `BURST_REPAIR_WINDOW_DAYS` | `src/farmbench/engine/water-rights.ts#WINTERISATION_DEADLINE_DAY`, `#WINTERISATION_COST_CENTS`, `#BURST_REPAIR_WINDOW_DAYS`, `#wellCapacityMm`, `#DEFAULT_WELL_FLOW_LPM` |
| Handler | Per-tick water/drought/freeze accumulation | `src/farmbench/engine/water-operations.ts#advanceWaterOpsNight` |
| Engine mutation | Yield decay with deficit (`pivotUniformityFactor`, `variableIrrigationFactor`); drought compounding; freeze/burst via `burstPipeOutcome`/`applyBurstToField`; wear via `applyMachineWear`; hazard via `breakdownHazard`; overdue via `infrastructureOverdueDays` | `src/farmbench/engine/water-rights.ts#pivotUniformityFactor`, `#burstPipeOutcome`, `#applyBurstToField`, `#droughtSeverityForState`, `src/farmbench/engine/variable-irrigation.ts#variableIrrigationFactor`, `src/farmbench/engine/infrastructure-service.ts#infrastructureOverdueDays` |
| Scheduler/Night caller | Night after night compounds the deficit/excess/freeze until the deadline/repair | `src/farmbench/engine/water-operations.ts#advanceWaterOpsNight` |
| Persisted state | Field water/moisture, drought legacy, burst/overdue debt (`totalBurstRepairCostCents`), right expiry, wear, service debt — integer-settled (`irrigationEnergyCostCents`, `BURST_PIPE_REPAIR_COST_CENTS`) | `src/farmbench/engine/water-rights.ts#totalBurstRepairCostCents`, `#BURST_PIPE_REPAIR_COST_CENTS`, `#irrigationEnergyCostCents`, `#irrigationWindowAdvice` |
| Observation/alert | Window advice, winterisation countdown, burst and overdue alerts escalate before loss | `src/farmbench/engine/water-rights.ts#irrigationWindowAdvice`, `#winterisationStatus`, `#infrastructureFailureCode` |
| Recovery action | Timely metered irrigation, winterization, burst repair arrest each progression at bounded residual damage | `src/farmbench/engine/water-rights.ts#applyWinteriseCompletion`, `#clearBurstFromField` |
| Buyer/disposal gate | Progressive damage flows into downgraded crop/asset quotes | `src/farmbench/engine/machinery.ts#resaleValueAtCondition` |
| Ledger/NAV settlement | Water/energy, repair, fines and yield loss post in integer cents without compounding | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: **Fully functional**

Evidence class: source-verified
