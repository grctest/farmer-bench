# Gate 5 — Persistent

Failed pumpkin stands, field history, pathogen pressure, over-held lots and receivables must survive their documented ticks, phases and years.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | No public action clears a stand, lot or debt except paid recovery or lawful disposal | `tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Year rollover has no silent-reset writer for stands, history, lots or receivables | `engine/state/field-state.ts`, `engine/state/storage-state.ts` |
| Handler | Completion stamps persist on harvest reports and graded lots across reads | `engine/postharvest.ts#GradedLotState`, `engine/crop-completion-harvest.ts#applyHarvestCompletion` |
| Engine mutation | `rotationPathogenPressure` and interval inoculum still read the pumpkin legacy after rollover | `engine/crop-quality.ts#rotationPathogenPressure`, `engine/crop-quality.ts#diseaseIntervalInoculum` |
| Scheduler/Night caller | Carry-over resumes the next crop year from persisted state | `engine/scheduler/carry-over.ts#autoResumeDecision`, `engine/tick.ts#runTick` |
| Persisted state | Four-season `fieldHistory` (rotation interval 2 for pumpkin), frozen over-held lots, open receivables | `engine/crop-quality.ts#ROTATION_INTERVAL_YEARS` |
| Observation/alert | Post-rollover field and NAV views still show the failed stand and carry lot | `engine/observe.ts#buildObservation` |
| Recovery action | Next-season replant is charged again; prior debts remain on the books | `engine/timing-curves.ts#replantEconomics` |
| Buyer/disposal gate | A carry lot still faces the same grade and contract gates in the new year | `engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | `assertStateInvariants` re-runs on persisted reads; NAV carries terminal truth forward | `engine/state/invariants.ts#assertStateInvariants`, `engine/scoring.ts#computeNav` |

An unharvested pumpkin field stays consequential into the next year: no completion means no lot is minted (`harvestToInventory` is reachable only through work-order completion), the stand and its history persist, and a new crop year inherits the pumpkin legacy rather than clearing it.

Verdict: Fully functional. Evidence class: source-verified.
