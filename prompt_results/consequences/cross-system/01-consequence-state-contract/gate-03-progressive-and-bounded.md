# Gate 03 — Progressive and bounded

Severity and clocks worsen with exposure under published clamps; no unbounded integer or arbitrary reset.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public action | Repeated omission re-enters the same clock path | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| Schema | Bounded task-record window caps history growth | `src/farmbench/engine/care.ts#MAX_CARE_TASK_RECORDS` |
| Registration | Calibration kinds are a closed published set | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` |
| Handler | Wear applied through bounded machine function | `src/farmbench/engine/machinery.ts#applyMachineWear` |
| Engine mutation | Yield penalty void factor is a published constant | `src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_VOID_FACTOR` |
| Scheduler caller | Paused-day cap forces cancel, never silent heal | `src/farmbench/engine/scheduler/carry-over.ts#AUTO_CANCEL_PAUSED_DAYS` |
| Persisted state | Wet-holding hours accumulate on the lot | `src/farmbench/engine/state/storage-state.ts#InventoryLotState` |
| Observation | Degradation disclosed before it is terminal | `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` |
| Buyer gate | Grade re-derived from persisted moisture/hours | `src/farmbench/engine/drying.ts#effectiveGradeForLot` |
| Settlement | Spoilage computed with bounded loss function | `src/farmbench/engine/drying.ts#wetBinSpoilageBu` |

Verdict: Pass. Evidence class: source-verified.
