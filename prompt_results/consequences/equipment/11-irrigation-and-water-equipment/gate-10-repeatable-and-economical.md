# Gate 10 — Repeatable and economical (irrigation/water)

A second season terminates in the traced seams without harness faults; guard paths fail safely and support cost is separate from economic viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Same public tools reused in season two; winterize/lay-up bridges seasons | `src/farmbench/engine/water-rights.ts#applyWinteriseCompletion`, `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` |
| Registration/availability predicate | Guards (feasibility, burst, right, overdue, grounded, configure gates) fail closed: a bad order is refused or priced, never silently executed | `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility`, `#pipeBurstIrrigationGate`, `src/farmbench/engine/machinery.ts#machineGrounded` |
| Handler | Scheduler resumes or pauses without crashing on carried water/debt/flags | `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder` |
| Engine mutation | Season-agnostic clamped math; sensor drift (`BASE_MOISTURE_ERROR_MM`, `moistureNoiseMultiplier`) stays advisory and cannot corrupt settlement authorities | `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice`, `#BASE_MOISTURE_ERROR_MM`, `#moistureNoiseMultiplier` |
| Scheduler/Night caller | `runTick` + Night passes terminate per day across 730-day carryover | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Season-two opening equals season-one closing (Gate 5); winterization is season-scoped, no phantom capacity | `src/farmbench/engine/water-rights.ts#winterisationStatus` |
| Observation/alert | Alerts and window advice re-fire in season two from carried state | `src/farmbench/engine/water-rights.ts#irrigationWindowAdvice` |
| Recovery action | Service/winterize/repair/drainage is the supported season bridge, charged at published rates | `src/farmbench/engine/water-operations.ts#servicePivot`, `#PIVOT_SERVICE_COST_CENTS` |
| Buyer/disposal gate | Distressed resale remains the economic backstop via the same quote gate | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |
| Ledger/NAV settlement | Support costs (water, energy, parts, labour, fines, downtime) post as costs; they never inflate output value, so technical support and economic viability stay separate | `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun` |

The recorded gaps (contamination, fire, spill containment, outlet parity) ride along into season two as unpriced behavior, not as crashes. Runtime termination itself was not re-probed.

Verdict: **Partially functional**

Evidence class: source-verified
