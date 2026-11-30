# Gate 10 — Repeatable and economical

A second season terminates without harness faults; live guards fail safely while helper-only hardening fails absent.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Full season replayable via public tools + Night ticks | `src/farmbench/engine/tick.ts#runTick` |
| Registration/availability | Burst/rights gates refuse instead of crashing | `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` |
| Handler | Sensor advice stays advisory, never mutates production | `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice` |
| Engine mutation | Lay-up returns pivots next season without phantom slots | `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` |
| Scheduler/Night caller | Scheduler completes or pauses irrigation deterministically | `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder` |
| Persisted state | Rollover preserves water, burst debt, rights, drought legacy | `src/farmbench/engine/water-rights.ts#winterisationStatus` |
| Observation/alert | Second-season alerts re-arm from persisted truth | `src/farmbench/engine/water-operations.ts#waterOpsAlerts` |
| Recovery | Support costs post separately from output value | `src/farmbench/engine/shop.ts#openRepairJob` |
| Buyer/disposal | Distressed resale available in later seasons | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |
| Ledger/NAV settlement | Multi-season NAV reconciles without compounding | `src/farmbench/engine/scoring.ts#scoreFarmRun` |

MISSING — safe failure of helper-only hardening: pump-pairing refusal, caller-input
handling, drift recalibration cost and load-shedding behavior never fire, so their
support economics cannot be separated from free.

Verdict: Partial
Evidence class: source-verified
