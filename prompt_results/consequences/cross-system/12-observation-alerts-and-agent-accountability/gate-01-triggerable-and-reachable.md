# Gate 01 — Triggerable and reachable

A public state change can create the damage and the observation path is reachable by a real caller, not a fixture-only helper.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Observation and read tools expose state through the registered catalog | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries` |
| Registration/availability predicate | Registry assembles one ordered view; availability filters by phase and state | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/tools/registry.ts#providerVisibleTools` |
| Handler | Dispatcher serves `get_observation` (including delta mode) with validation | `src/farmbench/runner/dispatcher.ts#invokeTool`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` |
| Engine mutation | Observation builds from live engine state, never fixtures | `src/farmbench/engine/observe.ts#buildObservation` |
| Scheduler/Night caller | Day-prompt and day-session paths consume the same observation | `src/farmbench/providers/prompt.ts#buildDayPrompt`, `src/farmbench/providers/session.ts#runProviderDay` |
| Persisted state | Damage state persists before any warning is emitted | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Observation/alert | Domain alerts aggregate field, herd, pest, postharvest, perennial, and value-added views | `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts` |
| Recovery action | Enabling-tool references install names before validation | `src/farmbench/engine/enabling-tool-integrity.ts#installRegisteredToolNames`, `src/farmbench/engine/enabling-tool-integrity.ts#isRegisteredToolReference` |
| Buyer/disposal gate | Sale and disposal tools read the same persisted truth the warnings describe | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/predation.ts#chooseDisposalMethod` |
| Ledger/NAV settlement | Observation never posts cash; settlement stays engine-driven | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: **Fully functional**

Evidence class: source-verified
