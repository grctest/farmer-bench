# Gate 06 — Observable and actionable

Due, failed, water, predation, automation and reserve notices disclose cause, ids and enabling recovery in time.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Infra due | Overdue notices | src/farmbench/engine/infrastructure-service.ts#infrastructureOverdueDays |
| Failure code | Failure-code disclosure | src/farmbench/engine/infrastructure-service.ts#infrastructureFailureCode |
| Water alerts | Water-ops alerts | src/farmbench/engine/water-operations.ts#waterOpsAlerts |
| Predation alerts | Predation alerts | src/farmbench/engine/predation.ts#predationAlerts |
| Automation alerts | Condition alerts | src/farmbench/engine/automation-assets.ts#automationAssetConditionAlerts |
| Reserve alert | Low-reserve alert | src/farmbench/engine/power-system.ts#lowGeneratorReserveAlert |
| Build observation | Agent-visible state | src/farmbench/engine/observe.ts#buildObservation |
| Sensor advice | Advice with error bands | src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice |
| Shed mode | Skip-all documented | src/farmbench/engine/power-system.ts#POWER_LOAD_SHEDDING_MODE |
| Tool entries | Public tool surface | src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries |

Verdict: Pass — cause, ids, deadlines and enabling tools are disclosed.

Evidence class: source-verified
