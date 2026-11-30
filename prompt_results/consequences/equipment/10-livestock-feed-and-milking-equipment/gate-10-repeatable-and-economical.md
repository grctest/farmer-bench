# Gate 10 — Repeatable and economical (feed/milking)

A second lactation/season reaches a terminal state in the traced seams without harness faults; guard paths fail safely and support cost is separate from economic viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Same public tools reused in season two; lay-up/draw-from-layup bridges seasons | `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` |
| Registration/availability predicate | Guards (`machineGrounded`, `bulkTankServiceable`, `stockOperatorQualified`, configure checks, completion gates) fail closed | `src/farmbench/engine/machinery.ts#machineGrounded`, `src/farmbench/engine/dairy-operations.ts#bulkTankServiceable`, `src/farmbench/engine/routine-husbandry.ts#stockOperatorQualified` |
| Handler | Scheduler resumes or pauses without crashing on carried health/SCC/spoilage/debt | `src/farmbench/engine/herd-work.ts#advanceHerdWorkNight` |
| Engine mutation | Season-agnostic clamped math; no season-indexed fault found in traced symbols | `src/farmbench/engine/dairy-operations.ts#dairyTankTick`, `src/farmbench/engine/machinery.ts#applyMachineWear` |
| Scheduler/Night caller | `runTick` + Night passes terminate per day across 730-day carryover | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Season-two opening equals season-one closing (Gate 5); lay-up is year-scoped, no phantom slot | `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` |
| Observation/alert | Alerts re-fire in season two from carried state | `src/farmbench/engine/dairy-operations.ts#bulkTankObservation` |
| Recovery action | Winterize/lay-up + spring service + health programme is the supported season bridge, charged at published rates | `src/farmbench/engine/herd-health-programme.ts#scheduleHealthProgramme` |
| Buyer/disposal gate | Distressed resale remains the economic backstop via the same quote gate | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |
| Ledger/NAV settlement | Support costs (service, parts, labour, downtime, disposal) post as costs; they never inflate output value, so technical support and economic viability stay separate | `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun` |

The recorded gaps (opening reachability, spill/fire, outlet parity) ride along into season two as unpriced behavior, not as crashes. Runtime termination itself was not re-probed.

Verdict: **Partially functional**

Evidence class: source-verified
