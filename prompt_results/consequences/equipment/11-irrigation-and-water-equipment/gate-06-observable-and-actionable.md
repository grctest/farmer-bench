# Gate 6 — Observable and actionable

Irrigation gates, `waterOpsAlerts`, `waterSystemStatus`, `winterisationStatus`, `burstPipeOutcome` and infrastructure notices disclose cause, ids and deadline in time.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Water and irrigation status tools public | `src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries` |
| Registration/availability | Availability predicates refuse infeasible runs early | `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` |
| Handler | Observation aggregates winter/burst/water alerts | `src/farmbench/engine/observe.ts#buildObservation` |
| Engine mutation | Sensor advice published before the run decision | `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice` |
| Scheduler/Night caller | Night tick rebuilds alerts after mutations | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Alerts keyed to field/asset/right ids | `src/farmbench/engine/water-operations.ts#waterOpsAlerts` |
| Observation/alert | Pivot inspection findings name uniformity loss | `src/farmbench/engine/water-rights.ts#walkPivotInspection` |
| Recovery | Every alert resolves to a registered enabling tool | `src/farmbench/engine/water-operations.ts#waterOpsAlerts` |
| Buyer/disposal | Right-expiry codes disclosed before sale/commitment | `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility` |
| Ledger/NAV settlement | Ice-breaking and service costs disclosed with amounts | `src/farmbench/engine/water-operations.ts#checkStockWater` |

Verdict: Pass
Evidence class: source-verified
