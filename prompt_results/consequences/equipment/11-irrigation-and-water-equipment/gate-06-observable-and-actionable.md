# Gate 6 — Observable and actionable (irrigation/water)

Irrigation-gate, winterisation, burst, water-system and infrastructure observations disclose cause, severity, affected ids, deadlines and enabling tools in time to act.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `get_water_status`, `get_upkeep`, `get_machinery_status`, infrastructure/drainage status reads | `src/farmbench/tools/registry/water.ts#waterToolEntries` (`get_water_status`), `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries` |
| Registration/availability predicate | Alerts fire from persisted moisture/right/burst/freeze/overdue truth, not caller labels | `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility`, `#pipeBurstIrrigationGate` |
| Handler | Observation builders assemble cause/severity/ids/deadline/`enablingTool` | `src/farmbench/engine/observe.ts#buildObservation` |
| Engine mutation | N/A (read path over Gates 2-3 writers) | `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` |
| Scheduler/Night caller | Alerts evaluated on tick/Night before windows close and before freeze bursts | `src/farmbench/engine/water-operations.ts#advanceWaterOpsNight` |
| Persisted state | Field water/moisture, right/well ledgers, winterisation/burst/overdue flags, trough freeze state | `src/farmbench/engine/water-operations.ts#waterOpsAlerts`, `#checkStockWater` |
| Observation/alert | This gate's subject: irrigate-gate refusals, `irrigationWindowAdvice`, `winterisationStatus`, `burstPipeOutcome`, `waterSystemStatus`, `waterOpsAlerts`, infrastructure notices — each with severity, ids, deadline, registered `enablingTool` | `src/farmbench/engine/water-rights.ts#irrigationWindowAdvice`, `#winterisationStatus`, `#burstPipeOutcome`, `src/farmbench/engine/water-operations.ts#waterSystemStatus`, `#waterOpsAlerts` |
| Recovery action | Each alert names its recovery (irrigate, winterize, `servicePivot`, burst repair, well/pump repair, trough heat, drainage) | `src/farmbench/engine/observe.ts#buildObservation` (`enablingTool`) |
| Buyer/disposal gate | Pre-sale water/damage reads make refusal visible before commitment | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` |
| Ledger/NAV settlement | Alert-driven recovery costs are the same ledger entries the alert predicts | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

No post-loss-only warning was found in the traced alert seams; moisture-sensor drift (`BASE_MOISTURE_ERROR_MM`) is advisory and does not suppress these alerts.

Verdict: **Fully functional**

Evidence class: source-verified
