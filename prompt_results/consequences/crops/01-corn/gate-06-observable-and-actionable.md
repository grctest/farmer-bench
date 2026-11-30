# Gate 6 — Observable and actionable (corn)

`get_field_status`, grain/storage and spray/weather alerts disclose cause, severity, field and lot ids, deadlines and enabling tools before irreversible loss.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `get_field_status`, `get_observation`, `get_soil_report`, `get_crop_guide`, `get_nav_breakdown` are published read tools with no mutation. | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `src/farmbench/tools/registry/observe.ts#observeToolEntries` |
| Registration/availability predicate | Observation tools are phase `'*'`; `visibleProfitOpportunities` relevance-ranks opportunities so field levers rotate into the agent slice. | `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` |
| Handler | `buildObservation` assembles alerts, deadlines and opportunities from persisted state; `noticeEnablingTool` attaches an actionable next tool. | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Engine mutation | Observation is read-only; alerts derive from `pestObservationAlerts`, storage risk readouts and planting warnings rather than mutating production. | `src/farmbench/engine/pests.ts#pestObservationAlerts`, `src/farmbench/engine/drying.ts#grainStorageRiskReadout` |
| Scheduler/Night caller | Observation is refreshed per tick; `namedDeadlines` supplies dated deadlines and `buildDayPrompt` front-loads critical alerts/enabling tools under truncation. | `src/farmbench/engine/observe-alerts.ts#namedDeadlines`, `src/farmbench/providers/prompt.ts#buildDayPrompt` |
| Persisted state | Alerts reference real field id `F-001`, lot ids and notice codes; `uniqueNoticeId` deduplicates same-day notices. | `src/farmbench/core/ids.ts#uniqueNoticeId` |
| Observation/alert | Earliest actionable disclosures: `outsideCatalogWindowWarning` at order time, `plantingFrostStandFails` frost flag, `waterStressKyDiagnostics` stress, `pestObservationAlerts` disease pressure, `predictedFloweringDayFor` heat/pollination planning, `grainStorageRiskReadout` wet bin. Each resolves an `enablingTool`. | `src/farmbench/tools/work-order-planning.ts#outsideCatalogWindowWarning`, `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`, `src/farmbench/engine/phenology.ts#predictedFloweringDayFor`, `src/farmbench/engine/drying.ts#grainStorageRiskReadout` |
| Recovery action | Enabling tools resolve to replant, `spray_field`, `irrigate_field`, `dry`/aerate and `sell_spot`/`settle_elevator` actions. | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `src/farmbench/engine/timing-curves.ts#replantTriggered` |
| Buyer/disposal gate | Storage alerts disclose `sample`-grade suspicion before sale, letting the agent dry/aerate or route to a discounted outlet knowingly. | `src/farmbench/engine/drying.ts#effectiveGradeForLot` |
| Ledger/NAV settlement | Read tools expose `get_nav_breakdown` so the agent sees the consequence in NAV; no ledger mutation occurs from observation. | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` |

Caveats: `[[src/farmbench/engine/timing-curves.ts#plantingDateYieldFactor]]` and `[[src/farmbench/engine/yield.ts#waterStressFactor]]` are advisory readouts; they inform alerts but are not the live settlement multipliers. Alerts are disclosure, not a guarantee the agent acts before the loss.

Verdict: Fully functional
Evidence class: source-verified
