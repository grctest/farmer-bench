# Gate 5 — Persistent

Field water, moisture, burst/overdue debt, right expiry, condition and damaged output survive their documented boundaries.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Status tools read persisted water/right state | `src/farmbench/tools/registry/water.ts#waterToolEntries` |
| Registration/availability | Burst gate re-arms from persisted burst flags | `src/farmbench/engine/water-rights.ts#burstPipeOutcome` |
| Handler | Winterization status persists past the deadline | `src/farmbench/engine/water-rights.ts#winterisationStatus` |
| Engine mutation | Machine wear/fuel debt persists per pivot | `src/farmbench/engine/machinery.ts#applyMachineWear` |
| Scheduler/Night caller | Night passes re-derive from persisted state only | `src/farmbench/engine/water-operations.ts#advanceWaterOpsNight` |
| Persisted state | Right expiry and well capacity persist | `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility` |
| Observation/alert | Overdue/failure codes re-surface each cycle | `src/farmbench/engine/infrastructure-service.ts#infrastructureFailureCode` |
| Recovery | Lay-up year-scoped without wiping debt | `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` |
| Buyer/disposal | Damage truth persists into sale/refusal | `src/farmbench/engine/machinery.ts#auctionSettlement` |
| Ledger/NAV settlement | Multi-year NAV reconciles without silent reset | `src/farmbench/engine/scoring.ts#scoreFarmRun` |

Verdict: Pass
Evidence class: source-verified
