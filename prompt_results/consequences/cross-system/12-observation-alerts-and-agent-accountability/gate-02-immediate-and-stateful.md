# Gate 2 — Immediate and stateful

**Verdict: Pass (source-verified).** The first damage mutates persisted state, and the next `buildObservation` reads that same truth.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | Any mutating tool (e.g. `harvest_field` → `harvest-gates.ts`; `manage_livestock` → livestock handlers). Schemas from `validateToolArgs`/`exportToolSchemas` |
| Registration/availability predicate | `availableToolsForState`; dispatcher re-checks phase, prerequisite, bankruptcy and `availableToolsForSession` |
| Handler | `tools/registry/field-work.ts#fieldWorkToolEntries`, `tools/livestock/registry-livestock.ts#manageLivestock` |
| Engine mutation | Handler returns new `FarmState`; `dispatcher.ts#invokeToolCore` commits `session.run = nextRun` after `assertStateInvariants` and `assertNoCatalogReferences` |
| Scheduler/Night caller | Tick progression in `engine/tick.ts`; observation reads post-tick state |
| Persisted state | Same state object the observation reads: grades, health, inventory, cash, ledger |
| Observation/alert | `buildObservation` derives alerts from the state (`domainObservationAlerts`, `fieldDecisionProjection`, `herdDecisionProjection`, `buildObservationTail`) |
| Recovery action | `enablingTool` validated at alert construction (`finalizeAlert`, `domainAlert`) |
| Buyer/disposal gate | Reads persisted grade/lot/withdrawal state (e.g. `harvest-gates.ts`, `livestock-sale-gate.ts`) |
| Ledger/NAV settlement | `postLedgerEntry` inside handlers; `computeNav` from persisted state |
| Exact source symbol | `dispatcher.ts#invokeToolCore`, `observe.ts#buildObservation`, `observe-alerts.ts#domainObservationAlerts` |
| Evidence class | source-verified |

## Supporting checks

- `invokeToolInternal` snapshots `stateHash`/`navCents` before the call and decorates an unchanged-state failure receipt with `stateHashBefore`/`navCentsBefore`, proving state persistence at the wire.
- The observation is a pure function of `FarmState`; there is no cached display state that could go stale between observation and settlement.
- `applyObservability` returns a copy at every non-`full` level and never mutates canonical state (header comment and implementation confirm).
- `stateHash` and `navBasis` travel with `get_observation`.

## Gaps logged

- `missing` observability filters derived rows (`applyObservability`) after the state is intact; the state truth is unchanged, only the disclosure is partial — tracked under Gate 6 and F-01.
