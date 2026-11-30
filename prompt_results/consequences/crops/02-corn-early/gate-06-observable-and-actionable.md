# Gate 6 — Observable and actionable (corn_early)

Field, frost, disease and grain alerts disclose cause, severity, ids, deadline and enabling tool in time to act; alias-based hiding of a lost early window would be a gap.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `get_field_status`, `get_crop_guide`, `get_observation`, `get_nav_breakdown` are published read tools with no mutation. | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `src/farmbench/tools/registry/observe.ts#observeToolEntries` |
| Registration/availability predicate | Observation verbs are phase `'*'`; enabling tools are front-loaded in the prompt slice by severity. | `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/providers/prompt.ts#buildDayPrompt` |
| Handler | `buildObservation` assembles alerts/deadlines; `noticeEnablingTool` attaches next tools; `namedDeadlines` supplies dates. | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `src/farmbench/engine/observe-alerts.ts#namedDeadlines` |
| Engine mutation | Observation reads stand/soil/lot/pest state; no mutation from read tools. | `src/farmbench/engine/observe-views.ts` |
| Scheduler/Night caller | Observation refreshes per tick; `pestObservationAlerts` is folded in; `buildDayPrompt` keeps the highest-severity alerts under truncation. | `src/farmbench/engine/observe-views.ts`, `src/farmbench/providers/prompt.ts#buildDayPrompt` |
| Persisted state | Alerts reference `F-001`, hybrid lot ids and notice codes; `uniqueNoticeId` deduplicates. | `src/farmbench/core/ids.ts#uniqueNoticeId` |
| Observation/alert | Earliest disclosures: `outsideCatalogWindowWarning` (Apr 10–May 25 window), `plantingFrostStandFails` (chill), `pestObservationAlerts` (0.55 disease rating), `predictedFloweringDayFor` (earlier anthesis), `grainStorageRiskReadout` (damp bin). | `src/farmbench/tools/work-order-planning.ts#outsideCatalogWindowWarning`, `src/farmbench/tools/work-order-planning.ts#plantingFrostStandFails`, `src/farmbench/engine/pests.ts#pestObservationAlerts`, `src/farmbench/engine/phenology.ts#predictedFloweringDayFor` |
| Recovery action | Enabling tools resolve to replant, `spray_field`, `irrigate_field`, dry/aerate and IP cleanout logging. | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `src/farmbench/engine/timing-curves.ts#replantTriggered` |
| Buyer/disposal gate | `ip_corn` document deadlines are published through `observeToolEntries` so a hybrid can keep or lose the premium knowingly. | `src/farmbench/tools/registry/observe.ts#observeToolEntries`, `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` |
| Ledger/NAV settlement | `get_nav_breakdown` exposes consequences; read tools do not post. | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` |

Gaps: `MISSING — distinct frost-escape alert for [[src/farmbench/engine/timing-curves.ts#calibratedPlantingCropForCrop]] collapse` (the warning reads the hybrid's catalog window but settlement uses the `corn` calibrated curve; no alert discloses the divergence). `MISSING — runtime frost-pocket microclimate alert under `realism_v1`` (advisory in source; no probe). The remaining alerts are live and carry enabling tools.

Verdict: Partially functional
Evidence class: source-verified
