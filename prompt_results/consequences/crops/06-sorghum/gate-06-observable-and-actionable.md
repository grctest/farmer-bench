# Gate 6 — Observable and actionable (sorghum)

Frost-tail, drought, heat, drydown and wet-bin alerts disclose cause, severity, ids, deadline and enabling tool before loss.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Observation verbs in `TOOL_REGISTRY` expose stand/soil/weed/grade/header state; schemas require field/lot ids. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Registration/availability predicate | Observability verbs are available in `full` observability whenever the stand/lot exists; no sorghum-specific blind spot. | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | `outsideCatalogWindowWarning` (late Jul 5 window) and `plantingFrostStandFails` (Oct-tail exposure) compute before binding. | `src/farmbench/tools/work-order-planning.ts#outsideCatalogWindowWarning`, `src/farmbench/tools/work-order-planning.ts#plantingFrostStandFails` |
| Engine mutation | Drought state via `waterStressKyDiagnostics` (explicit 0.65 band); heat exposure via `dailyWeather` against the 38 °C ceiling; drydown via `drydownMoisture`; wet bin via `mycotoxinRiskIndex`. | `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`, `src/farmbench/engine/harvest.ts#drydownMoisture` |
| Scheduler/Night caller | `buildObservation` assembles alerts each Night with `noticeEnablingTool` pointing at the resolving verb (replant, spray, irrigate, dry, dispose, correct header). | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Persisted state | Alerts quote field id, `cropStand.cropId = sorghum`, stage, GDD headroom to Oct 31, lot moisture/grade, and deadline (Jul 5 plant close, Oct 31 harvest close, 24–36 h holding bound). | `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` |
| Observation/alert | Earliest actionable alerts: late window, frost tail, boot drought, above-ceiling heat, drydown forecast, wet bin (`grainStorageRiskReadout`). | `src/farmbench/engine/drying.ts#grainStorageRiskReadout`, `src/farmbench/engine/pests.ts#pestObservationAlerts` |
| Recovery action | Every alert names its paid recovery with the enabling tool; alerts never claim a free reset. | `src/farmbench/engine/drying.ts#estimateDrying` |
| Buyer/disposal gate | Alerts never promise a sale; grade suspicion is disclosed before the ticket. | `src/farmbench/engine/drying.ts#effectiveGradeForLot` |
| Ledger/NAV settlement | Observation never posts ledger/NAV; it only reads persisted state. | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Fully functional
Evidence class: source-verified
