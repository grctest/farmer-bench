# Gate 04 — Propagating

Alerts and projections name all affected entities reached by the real coupling path, not only the first one.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Read tools expose per-entity field, herd, water, and storage views | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries` |
| Registration/availability predicate | State-gated tools admit every affected entity's view independently | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Zone-aware observation fans out to affected zones and fields | `src/farmbench/engine/zone-observability.ts` (validates guidance tool refs via `validateRegisteredToolReference`) |
| Engine mutation | Field and herd projections enumerate affected ids from coupling state | `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`, `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` |
| Scheduler/Night caller | Day session preserves the full affected set across provider turns | `src/farmbench/providers/session.ts#runProviderDay` |
| Persisted state | Sibling lots, cohorts, fields, and facilities carry independent stamps | `src/farmbench/engine/sprayer-hygiene.ts#contaminationFactor`, `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` |
| Observation/alert | Pest, weed, postharvest, and environmental alerts each name their affected scope | `src/farmbench/engine/observe-alerts.ts#pestForecastAlerts`, `src/farmbench/engine/observe-alerts.ts#weedManagementAlerts`, `src/farmbench/engine/observe-alerts.ts#environmentalReadinessAlerts` |
| Recovery action | Enabling tools resolve per affected entity, not once globally | `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference` |
| Buyer/disposal gate | Each buyer's refusal cites the presenting entity's persisted state | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Ledger/NAV settlement | Shared NAV reflects the union of per-entity outcomes exactly once | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: **Fully functional**

Evidence class: source-verified
