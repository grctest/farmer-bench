# Gate 6 — Observable and actionable (soybean)

Field, pollination, weather and grain alerts disclose cause, severity, ids, deadline and enabling tool before irreversible loss.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `get_field_status`, `get_crop_guide`, `get_observation`, `get_nav_breakdown` are published read tools; `get_seed_population_guide` exposes the 140,000 seeds/ac / 0.875 stand guardrails. | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries` |
| Registration/availability predicate | Observation verbs phase `'*'`; enabling tools front-loaded in the prompt slice. | `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/providers/prompt.ts#buildDayPrompt` |
| Handler | `buildObservation` assembles alerts/deadlines; `noticeEnablingTool` attaches next tools; `namedDeadlines` supplies dates. | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `src/farmbench/engine/observe-alerts.ts#namedDeadlines` |
| Engine mutation | Observation reads stand/soil/lot/pest/apiary state; no mutation. | `src/farmbench/engine/observe-views.ts` |
| Scheduler/Night caller | Observation refreshes per tick; `pollinationSensitivity` hive alerts and `pestObservationAlerts` are folded in; `buildDayPrompt` keeps highest-severity alerts. | `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/pests.ts#pestObservationAlerts`, `src/farmbench/providers/prompt.ts#buildDayPrompt` |
| Persisted state | Alerts reference `F-001`, lot ids, apiary contract ids and notice codes; `uniqueNoticeId` deduplicates. | `src/farmbench/core/ids.ts#uniqueNoticeId` |
| Observation/alert | Earliest disclosures: `outsideCatalogWindowWarning` (May 10–Jun 25 window), `plantingFrostStandFails` (R1–R3), `predictedFloweringDayFor` and `pollinationSensitivity` (hive placement), `waterStressKyDiagnostics` (pod fill), `pestObservationAlerts` (bloom hive risk), `grainStorageRiskReadout` (damp bin). | `src/farmbench/tools/work-order-planning.ts#outsideCatalogWindowWarning`, `src/farmbench/engine/bees.ts#pollinationSensitivity`, `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics` |
| Recovery action | Enabling tools resolve to replant, `spray_field` (with hive guard), `irrigate_field`, dry/aerate and IP document filing. | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `src/farmbench/engine/bees.ts#bloomSprayHiveRisk` |
| Buyer/disposal gate | `observeToolEntries` publishes `ip_soybean`/`high_oleic_soybean` document deadlines so a food-grade claim can stay eligible knowingly. | `src/farmbench/tools/registry/observe.ts#observeToolEntries`, `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` |
| Ledger/NAV settlement | `get_nav_breakdown` exposes consequences; read tools do not post. | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` |

Note: `pollinationSensitivityForEffect` is an observability helper with one read-tool caller; the live pollination yield path is `pollinationFactor`/`canonicalPollinationFactor`, so the alert and the settlement effect agree on the same 0.25 `light` sensitivity.

Verdict: Fully functional
Evidence class: source-verified
