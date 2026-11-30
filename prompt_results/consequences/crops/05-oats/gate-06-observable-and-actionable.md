# Gate 6 — Observable and actionable (oats)

Frost, drought, wet-harvest and mould alerts disclose cause, severity, ids, deadline and enabling tool before loss.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Observation verbs in `TOOL_REGISTRY` expose stand/soil/weed/grade state; schemas require field/lot ids. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Registration/availability predicate | Observability verbs are available in `full` observability whenever the stand/lot exists; no oats-specific blind spot. | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | `outsideCatalogWindowWarning` (late seedbed) and `plantingFrostStandFails` (freeze/boot exposure) compute before binding. | `src/farmbench/tools/work-order-planning.ts#outsideCatalogWindowWarning`, `src/farmbench/tools/work-order-planning.ts#plantingFrostStandFails` |
| Engine mutation | Frozen-seedbed thinness via `soilTemperatureGate`; Ky drought via `waterStressKyDiagnostics`; wet-harvest forecast via `estimateFieldHarvestMoisturePct`; bin mould via `mycotoxinRiskIndex`. | `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`, `src/farmbench/engine/drying.ts#mycotoxinRiskIndex` |
| Scheduler/Night caller | `buildObservation` assembles alerts each Night with `noticeEnablingTool` pointing at the resolving verb (replant, spray, dry, aerate, dispose). | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Persisted state | Alerts quote field id, `cropStand.cropId = oats`, stage, lot moisture/grade, and deadline (Apr 25 plant close, Jul 25 harvest close, 120–168 h holding bound). | `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` |
| Observation/alert | Earliest actionable alerts: frozen seedbed, frost/boot risk, boot drought, wet-harvest forecast, mouldy bin (`grainStorageRiskReadout`, `sampleGradeSuspected`). | `src/farmbench/engine/drying.ts#grainStorageRiskReadout`, `src/farmbench/engine/pests.ts#pestObservationAlerts` |
| Recovery action | Every alert names its paid recovery with the enabling tool; alerts never claim a free reset. | `src/farmbench/engine/drying.ts#estimateDrying` |
| Buyer/disposal gate | Alerts never promise a sale; grade suspicion is disclosed before the ticket. | `src/farmbench/engine/drying.ts#effectiveGradeForLot` |
| Ledger/NAV settlement | Observation never posts ledger/NAV; it only reads persisted state. | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Fully functional
Evidence class: source-verified
