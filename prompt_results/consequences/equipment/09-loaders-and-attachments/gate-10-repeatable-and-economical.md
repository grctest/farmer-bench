# Gate 10 — Repeatable and economical (loaders/attachments)

A second season terminates without harness faults in the traced seams; guards fail safe, and support cost is reported separately from economic viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Same public tools reused in season two; lay-up/draw-from-layup bridges seasons | `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` |
| Registration/availability predicate | Guards (`machineGrounded`, `checkMachineConfigure`, parts/downtime gates) fail closed: a bad order is refused or paused, never silently executed | `src/farmbench/engine/machinery.ts#machineGrounded`, `#checkMachineConfigure` |
| Handler | Scheduler resumes or re-queues without crashing on carried wear/debt/flags | `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder` |
| Engine mutation | Wear/fuel/cold/breakdown math is season-agnostic and clamped; no season-indexed divide-by-zero or unbounded growth found in traced symbols | `src/farmbench/engine/machinery.ts#applyMachineWear`, `#breakdownHazard` |
| Scheduler/Night caller | `runTick` + Night passes terminate per day; 730-day persistence horizon asserted by design | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Season-two opening state equals season-one closing state (Gate 5); no phantom capacity | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` |
| Observation/alert | Alerts re-fire in season two from carried state | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Winterize/lay-up + spring service is the supported season bridge, charged at published rates | `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` |
| Buyer/disposal gate | Distressed resale remains available as the economic backstop via the same quote gate | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |
| Ledger/NAV settlement | Support costs (service, parts, fuel, downtime) post as costs; they never inflate output value, so technical support and economic viability stay separate | `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun` |

The recorded gaps (wrong-attachment, overload, fire, spill, contamination) ride along into season two as unpriced behavior, not as crashes. No harness fault was found in the traced seams; runtime termination itself was not re-probed.

Verdict: **Partially functional**

Evidence class: source-verified
