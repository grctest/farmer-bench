# Gate 6 — Observable and actionable (cover mix)

Biomass, termination-deadline, seed-set and frost alerts disclose cause and ids, but the grazing domain-gate alert is unconfirmed.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Status and field-status verbs expose intercrop, biomass and window facts to the agent. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Observation verbs remain available in every phase. | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | `buildObservation` assembles biomass, deadline and seed-set notices. | `src/farmbench/engine/observe.ts#buildObservation` |
| Engine mutation | Alerts derive from persisted biomass/GDD and seedbank state, not projections. | `src/farmbench/engine/intercropping.ts#intercropFactor` |
| Scheduler/Night caller | Night pass refreshes biomass, deadline and frost counts. | `src/farmbench/engine/agronomy.ts#createAgronomySystem` |
| Persisted state | Field, intercrop and follower ids are carried in the notice payloads. | `src/farmbench/engine/intercropping.ts#intercropAlerts` |
| Observation/alert | `intercropAlerts` names cause, severity, ids, deadline and `enablingTool`. | `src/farmbench/engine/intercropping.ts#intercropAlerts` |
| Recovery action | MISSING — premature-grazing domain alert: `grazeCoverCrop` is verified as a handler, but the no-biomass/no-herd refusal alert with a resolving `enablingTool` is unconfirmed. | `src/farmbench/engine/intercropping.ts#grazeCoverCrop` |
| Buyer/disposal gate | No buyer alerts exist, correctly: there is no sale. | `src/farmbench/engine/scoring.ts#soilServiceCreditCents` |
| Ledger/NAV settlement | Notices never post ledger entries; observation is read-only. | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Partially functional
Evidence class: source-verified
