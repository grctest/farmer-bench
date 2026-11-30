# Gate 02 — Immediate and stateful

The first material effect of every covered deferral changes persisted asset, field,
livestock, water, power, automation, sensor or liability state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Missed inspection accrues overdue; blocked outlet sets drainage state; outage report sets counters | `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset`, `src/farmbench/engine/water-operations.ts#setDrainageBlocked`, `src/farmbench/engine/power-system.ts#reportGridOutage` |
| Registration/availability predicate | Failure-code and field-gate predicates read persisted condition/failed stamps | `src/farmbench/engine/infrastructure-service.ts#infrastructureFailureCode`, `#infrastructureFieldGate` |
| Handler | Failed stamp set when condition crosses 20 pct; overdue computed from due day | `src/farmbench/engine/infrastructure-service.ts#STRUCTURE_FAILED_CONDITION_PCT`, `#infrastructureOverdueDays` |
| Engine mutation | Condition/failed/drainage/power/automation/sensor mutations all write state | `src/farmbench/engine/infrastructure-assets.ts#repairInfrastructureAsset`, `src/farmbench/engine/water-operations.ts#controlledDrainageRetention`, `src/farmbench/engine/automation-assets.ts#useAutomationAsset` |
| Scheduler/Night caller | Scheduler blocks field work on failed infrastructure; Night automation skips unpowered rules | `src/farmbench/engine/infrastructure-assets.ts#infrastructureBlocksField` (4 scheduler call sites), `src/farmbench/engine/automation.ts#runNightAutomations` |
| Persisted state | `conditionPct`, `failed`, `dueDay`, drainage blockage, `sensor.drift`, outage days, energy sites | `src/farmbench/engine/infrastructure-assets.ts#InfrastructureAssetState` |
| Observation/alert | Escape, predation and power-unavailable notices derive from the same stamps | `src/farmbench/engine/predation.ts#predationRisk`, `src/farmbench/engine/observe-alerts.ts#IRRIGATION_POWER_UNAVAILABLE` |
| Recovery action | Inspection/repair/service write stamps and costs immediately | `src/farmbench/engine/automation-assets.ts#serviceAutomationAsset` |
| Buyer/disposal gate | Resale and disposal read current condition/liability at sale time | `src/farmbench/engine/automation-assets.ts#sellAutomationAsset` |
| Ledger/NAV settlement | Annual maintenance, repair and energy costs post to ledger/NAV | `src/farmbench/engine/automation-assets.ts#chargeAutomationAnnualMaintenance`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Fully functional
Evidence class: source-verified
