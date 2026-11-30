# Gate 2 — Immediate and stateful (irrigation/water)

The first material effect of every reachable trigger changes persisted pivot, field water, soil moisture, crop, livestock water, water-right, infrastructure or liability state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Skipped/delayed `irrigate`; wrong rate/depth; missed winterization; expired-right run; pump-breakdown neglect | `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` |
| Registration/availability predicate | Feasibility/burst/right gates decide refuse-vs-price before the first mutation | `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility`, `#pipeBurstIrrigationGate` |
| Handler | Completion writers persist the first debit/credit immediately | `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion`, `#applyWinteriseCompletion`, `#applyBurstToField` |
| Engine mutation | Field water/soil moisture movement; energy accrual; winterisation flag; burst activation (`burstActive`); machine wear/fuel via `applyMachineWear` | `src/farmbench/engine/water-rights.ts#burstActive`, `#irrigationVolumeLitres`, `src/farmbench/engine/machinery.ts#applyMachineWear` |
| Scheduler/Night caller | First Night pass folds the mutation into crop/livestock/infra state | `src/farmbench/engine/water-operations.ts#advanceWaterOpsNight` |
| Persisted state | Pivot condition/hours/fuel/service; field water/moisture; right/well capacity ledgers; water-system/pump condition; `winterisationStatus` | `src/farmbench/engine/water-rights.ts#winterisationStatus`, `src/farmbench/engine/water-operations.ts#waterSystemStatus`, `#recordWateringRound` |
| Observation/alert | First gate/alert reads the same mutated seam | `src/farmbench/engine/water-rights.ts#burstPipeOutcome`, `src/farmbench/engine/water-operations.ts#waterOpsAlerts` |
| Recovery action | Every first mutation has a paired paid recovery writer | `src/farmbench/engine/water-operations.ts#servicePivot` |
| Buyer/disposal gate | Grade/quotes read the mutated water/damage truth immediately | `src/farmbench/engine/machinery.ts#resaleValueAtCondition` |
| Ledger/NAV settlement | Water/energy/repair/fine effects post through the ledger into NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

Unreachable triggers (contamination, fire) have no first mutation by definition; see Gate 1.

Verdict: **Fully functional**

Evidence class: source-verified
