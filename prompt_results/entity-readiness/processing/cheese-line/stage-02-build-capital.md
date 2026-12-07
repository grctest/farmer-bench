# Stage 2 - Build and capital

`build_processing_line` charges the published 9,000,000 ¢ capital from state, appends one NAV-bearing structure, and refuses a repeat build or an over-cap build before posting anything.

## Evidence matrix

| Gate | Evidence | Source symbol (file:line) | Class |
|---|---|---|---|
| Exposed | single `build_processing_line` entry, phase `M/A/E`, domain `field_work` | `registry/value-added-processing.ts:74-94` | source-verified |
| Reachable | opening cash is 10,000,000 ¢, so the 9,000,000 ¢ line is affordable on day 1 | `src/farmbench/engine/scenario.ts:83` (`STARTING_CASH_CENTS`) | source-verified |
| Executed | handler reads `kind`/`lineKind`, validates, calls the engine | `registry/value-added-processing.ts:83-93` | source-verified |
| Idempotence | repeat build of same kind returns `ALREADY_INSTALLED` before posting | `value-added-processing.ts:552-554` | source-verified |
| Cap | `RECORD_CAP_EXCEEDED` at 6 lines before posting | `value-added-processing.ts:555-557` | source-verified |
| Funds | `INSUFFICIENT_FUNDS` before posting | `value-added-processing.ts:558-560` | source-verified |
| Ledger | debit `equipment`, credit `cash` for exactly capitalCents | `value-added-processing.ts:562-578`; account `equipment` is an asset | source-verified |
| NAV | structure appended with `resaleValueCents = capitalCents`; NAV counts `state.structures` | `value-added-processing.ts:579-586`; `src/farmbench/engine/scoring.ts:584-590` | source-verified |
| Failed build posts nothing | every guard returns `{ok:false}` before `postLedgerEntry` | `value-added-processing.ts:548-560` | source-verified |
| Invariant | line count cap; structure referenced from line id | `invariants-extra.ts:849-868`; `assertStructureReferences` called in `state/invariants.ts:159` | source-verified |

## Trace

- Public tool/action: `build_processing_line` (`registry/value-added-processing.ts:77-93`).
- Schema: `kind`/`lineKind` strings plus the shared field-work key set (`src/farmbench/tools/input-schema-fallbacks.json`).
- Availability: phase `M/A/E`, no `available` predicate or prerequisite.
- Handler: `buildProcessingLine(state, kind, state.clock)` (`value-added-processing.ts:542`).
- Engine mutation: appends `StructureState{id, name, capacity, capacityUnit:'kg/day', condition:100, resaleValueCents}` and a `ProcessingLineState` (`:579-611`).
- Scheduler/Night caller: none required for a capital purchase.
- Persisted state: `structures` and `extendedSystems.valueAdded.lines`.
- Observation: the line appears in `get_value_added_status.lines`.
- Ledger/NAV settlement: cash -9,000,000, equipment +9,000,000; NAV structures +9,000,000, cash -9,000,000, so NAV is unchanged at build (capital is reclassified, not created).
- Invariants: structure references and line cap survive the next tick (`runTick` calls `assertStateInvariants`, `tick.ts:116-118`).

## Notes

The build id is `VAL-${kind}-${yearIndex}-${day}-${lines.length+1}` (`:561`). Because a repeat kind is refused, the ordinal suffix is not the uniqueness authority; the per-kind guard is.

## Stage verdict

Fully functional.
