# Stage 5 - Reachability

Verdict: **Partially functional**: the tool is exposed and reachable, but there is no refusal path for a full queue because the tool cannot change anything.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| `get_competitors` is registered once in `advancedSystemsToolEntries` | source-verified | `src/farmbench/tools/registry/advanced-systems.ts:2756-2762`, included at `:2902-2912` |
| Phase `'*'`, domain `competitors`, read-only | source-verified | `advanced-systems.ts:2757-2760` |
| No state prerequisite hides it | source-verified | `availableToolsForState` filter (`src/farmbench/tools/registry.ts:955-979`); the entry declares no `available`/`prerequisite`
| It reports the arena summary, competitor rows, shared capacity, clearing and relative NAV | source-verified | `advanced-systems.ts:2848-2899` |
| The contractor block scales the displayed quote by the farm share | source-verified | `advanced-systems.ts:2795-2804`, `:2855-2875`
| No refusal or enabling-tool field exists for a full queue | source-verified | the handler always returns `code: 'OK'` (`advanced-systems.ts:2848`); nothing checks occupancy against a limit
| The real booking refusal lives in `schedule_delivery` / `hire_contractor` instead | source-verified | `src/farmbench/tools/registry/logistics.ts:1355-1390` (`SLOT_FULL` with `nextAvailableDay`); `src/farmbench/tools/registry/machinery/hire-contractor.ts:380-410` (`CONTRACTOR_UNAVAILABLE` with `nextAvailableWeek`)

## Complete trace

- **Public tool/action and schema**: `get_competitors` (`domain: competitors`, `action: get_status`, `phase: '*'`, `readOnly: true`, no input schema) - `advanced-systems.ts:2756-2762`.
- **Registration/availability**: `advancedSystemsToolEntries` (`:2902-2912`); no predicate.
- **Handler**: `advanced-systems.ts:2763-2900`.
- **Engine mutation**: none.
- **Scheduler/Night caller**: none.
- **Persisted state and invariants**: reads `state.competitors`, `state.market`, `state.inventory`, `state.scheduled`.
- **Observation/alert**: the tool payload itself (`summary`, `competitors`, `sharedCapacity`, `sharedMarketClearing`, `relativeNavRows`, `contractorCapacity`).
- **Ledger/NAV settlement**: none.

## Findings

- **NH-06 (Low)**: the prompt's "specific refusal when the queue is full" has no counterpart: the read-only tool always succeeds. Fix: either add an occupancy readout with an explicit warning/refusal code when the shared elevator is at capacity, or document the read-only scope. Positive regression: when NPC occupancy leaves no room, the payload carries a `FULL` status and the next enabling tool (`schedule_delivery` with `nextAvailableDay`). Negative regression: a non-full day stays `OK`.
