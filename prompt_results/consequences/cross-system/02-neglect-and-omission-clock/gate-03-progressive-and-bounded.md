# Gate 3 — Progressive and bounded

Repeated omission worsens state under published clamps; a single later action cannot erase accumulated debt.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Repeated skip needs no repeated tool | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Time-gated degradation, not tool-gated | `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` |
| Handler | Night handlers compound daily | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| Engine mutation | Lactation factor cuts yield per missed session | `src/farmbench/engine/dairy-operations.ts#missedMilkingFactor`, `#dailyMilkKg` |
| Scheduler/Night caller | Wear and breakdown hazard grow with hours | `src/farmbench/engine/machinery-system.ts#applyMachineWear`, `#breakdownHazard` |
| Persisted state | Service-overdue hours and calibration drift persist | `src/farmbench/engine/machinery-system.ts#machineServiceOverdue`, `src/farmbench/engine/calibration.ts#calibrationOverdue` |
| Observation/alert | Escalating due-chore and projection severity | `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` |
| Recovery action | Double chore or double milking cannot recover a skipped one | `src/farmbench/engine/dairy-operations.ts#missedMilkingFactor` |
| Buyer/disposal gate | Warm-tank grade holds until a paid reset | `src/farmbench/engine/dairy-operations.ts#tankDumpNotice` |
| Ledger/NAV settlement | Mortality and spoilage settle as bounded integers | `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` |

Verdict: **Partially functional**
Evidence class: source-verified
