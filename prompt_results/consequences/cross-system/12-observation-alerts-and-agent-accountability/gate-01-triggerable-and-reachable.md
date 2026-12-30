# Gate 1 — Triggerable and reachable

**Verdict: Pass (source-verified).** A public state change creates the damage, and the observation path is reachable from a real caller (`createSession` → `get_observation` / `buildDayPrompt` → `buildObservation`). No fixture-only helper is required.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `get_observation` (`order 0`, `phase:'*'`, schema-less/paged read) and the prompt builder; every mutation tool (e.g. `harvest_field`, `manage_livestock`, `sell_spot`) is admitted via `exportToolSchemas` (`tools/registry.ts#exportToolSchemas`) |
| Registration/availability predicate | `providerVisibleTools` filters `isAgentAdmitted`; `availableToolsForState(state, phase)` applies phase, `available(state)`, `prerequisite` and the livestock-only / `externalLaborAllowed` gates |
| Handler | `tools/registry/observe.ts` `observeToolEntries` → `buildObservation`; prompt path `providers/session.ts#runProviderDay` → `providers/prompt.ts#buildDayPrompt` |
| Engine mutation | The damage itself is engine state (field/herd/inventory/contract); observation is a pure read of `FarmState` |
| Scheduler/Night caller | `engine/tick.ts` runs Night systems; observation reads the resulting state next tick |
| Persisted state | `state.fields`, `state.livestock`, `state.inventory`, `state.contracts`, `state.notices`, `state.ledger` |
| Observation/alert | `engine/observe.ts#buildObservation` calls `buildObservationTail` → `observe-views.ts#buildObservationTail` → `domainObservationAlerts`, `mergeAlertsById`, `namedDeadlines` |
| Recovery action | The alert's `enablingTool` is validated against installed registry names by `observe-alerts.ts#finalizeAlert` / `domainAlert` |
| Buyer/disposal gate | `engine/livestock-sale-gate.ts#livestockSaleGate`, `tools/livestock/registry-apiary-harvest.ts#honeyTradeBlocked`, `tools/harvest-gates.ts` — all read persisted state, not observation rows |
| Ledger/NAV settlement | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#computeNav` via `engine/facade.ts#navSnapshot` |
| Exact source symbol | `observe.ts#buildObservation`, `providers/session.ts#runProviderDay`, `providers/prompt.ts#buildDayPrompt` |
| Evidence class | source-verified |

## Supporting checks

- `observeToolEntries` registers `get_observation` at `order 0` with `phase:'*'` and invokes `buildObservation(state, { seed, systemNames, includeYesterday })`.
- `buildDayPrompt` calls `cachedObservation(session.run.state, ...)` and then `applyObservability`, so the prompt sees the same world as `get_observation`.
- The dispatcher's `observationWithSessionContext` re-applies observability to the `get_observation` read payload and routes `mode:'delta'` through `observationDelta`, so both read shapes are reachable from a public tool.
- Alert sources have live callers in `observe-views.ts#buildObservationTail` (verified for `perennialPaybackAlerts`, `valueAddedAlerts`, `postharvestAlerts`, `weedManagementAlerts`, `pestForecastAlerts`, `environmentalReadinessAlerts`, `domainObservationAlerts`, `cashFlowAlerts`).

## Gaps logged

- None blocking reachability. G-F03/F-01 (strict validation and missing-observability drop) are recorded in later gates.
