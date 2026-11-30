# Gate 6 — Observable and actionable (alfalfa)

Stand-age, winterkill, cut-window, rain and bale-moisture alerts disclose cause and ids, but the graze-before-biomass domain outcome is unconfirmed.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Status and field-status verbs expose stand, lot and window facts to the agent. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Observation verbs remain available in every phase. | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | `buildObservation` assembles stand, cut, rain and moisture notices. | `src/farmbench/engine/observe.ts#buildObservation` |
| Engine mutation | Alerts derive from persisted stand age/stage and lot moisture, not projections. | `src/farmbench/engine/phenology.ts#stageForStandGdd` |
| Scheduler/Night caller | Night pass refreshes cut-window, rain-forecast and bale-moisture counts. | `src/farmbench/engine/agronomy.ts#createAgronomySystem` |
| Persisted state | Stand ids, cutting-lot ids and moisture pct are carried in the notice payloads. | `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` |
| Observation/alert | Cut-window and moisture alerts name ids, severity, deadline and `enablingTool`. | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | MISSING — premature-grazing domain outcome: `grazeCoverCrop` is verified as a handler, but the no-herd / no-biomass refusal-and-N-credit-loss caller outcome is unconfirmed in this audit. | `src/farmbench/engine/intercropping.ts#grazeCoverCrop` |
| Buyer/disposal gate | Alerts resolve `enablingTool` names for sale/diversion verbs. | `src/farmbench/engine/elevator.ts#buildSettlementTicket` |
| Ledger/NAV settlement | Notices never post ledger entries; observation is read-only. | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Partially functional
Evidence class: source-verified
