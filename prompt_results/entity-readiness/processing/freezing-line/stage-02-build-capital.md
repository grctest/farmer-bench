# Stage 2 - Build and capital

`build_processing_line` charges 5,600,000 ¢ from state, appends one NAV-bearing structure, and refuses a repeat or over-cap build before posting.

## Evidence matrix

| Gate | Evidence | Source symbol (file:line) | Class |
|---|---|---|---|
| Exposed | single `build_processing_line` entry | `tools/registry/value-added-processing.ts:74-94` | source-verified |
| Reachable | opening cash 10,000,000 ¢ > 5,600,000 ¢ | `src/farmbench/engine/scenario.ts:83` | source-verified |
| Idempotence | `ALREADY_INSTALLED` before posting | `value-added-processing.ts:552-554` | source-verified |
| Cap | `RECORD_CAP_EXCEEDED` | `value-added-processing.ts:555-557` | source-verified |
| Funds | `INSUFFICIENT_FUNDS` | `value-added-processing.ts:558-560` | source-verified |
| Ledger | debit `equipment`, credit `cash` 5,600,000 | `value-added-processing.ts:562-578` | source-verified |
| NAV | structure at `resaleValueCents = capitalCents`, counted once | `value-added-processing.ts:579-586`; `scoring.ts:584-590` | source-verified |
| Failed build posts nothing | guards precede ledger | `value-added-processing.ts:548-560` | source-verified |

## Trace

- Handler: `buildProcessingLine(state, kind, state.clock)` (`:542`).
- Mutation: appends `StructureState` + `ProcessingLineState` (`:579-611`).
- Ledger/NAV: capital reclassified cash → structure; NAV unchanged.
- Invariants: structure references and cap survive the tick (`tick.ts:116-118`).

## Stage verdict

Fully functional.
