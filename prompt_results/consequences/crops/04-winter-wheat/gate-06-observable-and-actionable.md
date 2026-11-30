# Gate 6 — Observable and actionable (winter wheat)

Vernalization, winterkill, Fusarium, sprout and wet-bin alerts disclose cause, severity, ids, deadline and enabling tool in time to act.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Observation verbs in `TOOL_REGISTRY` expose stand/chill/weed/grade state; schemas require field/lot ids. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Registration/availability predicate | Observability verbs are available in `full` observability whenever the stand/lot exists; no wheat-specific blind spot. | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Warning handlers compute `outsideCatalogWindowWarning` (late plant) and `plantingFrostStandFails` (freeze exposure) before binding. | `src/farmbench/tools/work-order-planning.ts#outsideCatalogWindowWarning`, `src/farmbench/tools/work-order-planning.ts#plantingFrostStandFails` |
| Engine mutation | Chill fraction via `vernalizationProgress`; flowering gate via `stageForStandGdd`; head-blight risk via `diseaseInfectionPressure`; field moisture via `estimateFieldHarvestMoisturePct`. | `src/farmbench/engine/phenology.ts#vernalizationProgress`, `src/farmbench/engine/pests.ts#diseaseInfectionPressure` |
| Scheduler/Night caller | `buildObservation` assembles alerts each Night with `noticeEnablingTool` pointing at the resolving verb on the correct side of the boundary. | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Persisted state | Alerts quote field id, `cropStand.cropId`, chill hours, stage, lot moisture/grade, and deadline (e.g. Feekes 10.5.1 window, Jul 20 year-two close). | `src/farmbench/engine/phenology.ts#vernalizationSatisfied` |
| Observation/alert | Earliest actionable alerts: un-met chill (autumn), winterkill risk (freeze), wet head-emergence (Fusarium), sprout risk (past Jul 20), wet bin (`grainStorageRiskReadout`). | `src/farmbench/engine/drying.ts#grainStorageRiskReadout`, `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics` |
| Recovery action | Every alert names its paid recovery: autumn replant, Feekes-timed spray, drying/aeration, disposal — each with `enablingTool`. | `src/farmbench/engine/drying.ts#estimateDrying`, `src/farmbench/engine/timing-curves.ts#replantEconomics` |
| Buyer/disposal gate | Alerts never promise a sale; grade suspicion (`sampleGradeSuspected`) is disclosed before the ticket, not at it. | `src/farmbench/engine/drying.ts#effectiveGradeForLot` |
| Ledger/NAV settlement | Observation never posts ledger/NAV; it only reads persisted state, so alerts cannot double-charge. | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Fully functional
Evidence class: source-verified
