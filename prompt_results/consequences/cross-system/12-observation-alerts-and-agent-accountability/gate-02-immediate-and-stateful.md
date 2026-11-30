# Gate 02 — Immediate and stateful

First damage changes persisted state and the observation reads that same truth; no warning floats free of mutated state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Domain read tools mirror engine truth with basis and enabling tool | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` |
| Registration/availability predicate | Schemas exported once from the single registry | `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Handler | Observation context and tail assemble from the post-mutation state | `src/farmbench/engine/observe-views.ts#buildObservationContext`, `src/farmbench/engine/observe-views.ts#buildObservationTail` |
| Engine mutation | First observation row describes the same mutated cause and affected ids | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe.ts#observationDelta` |
| Scheduler/Night caller | Briefing path summarizes the same persisted facts | `src/farmbench/engine/observe.ts#buildBriefing` |
| Persisted state | Field, herd, pest, and postharvest stamps persist at the first tick | `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`, `src/farmbench/engine/pests.ts#advancePestPressure` |
| Observation/alert | Field and herd projections carry cause, severity, and affected ids | `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`, `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` |
| Recovery action | Enabling-tool names parse and resolve against the registry | `src/farmbench/engine/enabling-tool-integrity.ts#parseToolReference`, `src/farmbench/engine/enabling-tool-integrity.ts#isRegisteredToolReference` |
| Buyer/disposal gate | Gates bind persisted flags regardless of whether a warning was shown | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` |
| Ledger/NAV settlement | State hash and invariants pin the pre-warning truth | `src/farmbench/engine/facade.ts#stateHash`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Verdict: **Fully functional**

Evidence class: source-verified
