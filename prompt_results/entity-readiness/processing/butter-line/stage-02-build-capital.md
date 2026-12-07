# Stage 2 - Build and capital

`build_processing_line` charges 4,500,000 ¢ from state, appends one NAV-bearing structure, and refuses a repeat or over-cap build before posting anything.

## Evidence matrix

| Gate | Evidence | Source symbol (file:line) | Class |
|---|---|---|---|
| Exposed | single `build_processing_line` entry | `tools/registry/value-added-processing.ts:74-94` | source-verified |
| Reachable | opening cash 10,000,000 ¢ exceeds 4,500,000 ¢ | `src/farmbench/engine/scenario.ts:83` | source-verified |
| Idempotence | `ALREADY_INSTALLED` before posting | `value-added-processing.ts:552-554` | source-verified |
| Cap | `RECORD_CAP_EXCEEDED` at 6 lines | `value-added-processing.ts:555-557` | source-verified |
| Funds | `INSUFFICIENT_FUNDS` before posting | `value-added-processing.ts:558-560` | source-verified |
| Ledger | debit `equipment`, credit `cash` 4,500,000 | `value-added-processing.ts:562-578` | source-verified |
| NAV | structure `resaleValueCents = capitalCents`; counted in NAV | `value-added-processing.ts:579-586`; `scoring.ts:584-590` | source-verified |
| Failed build posts nothing | all guards precede the ledger | `value-added-processing.ts:548-560` | source-verified |

## Trace

- Public tool: `build_processing_line` (`kind`/`lineKind`).
- Handler: `buildProcessingLine(state, kind, state.clock)` (`:542`).
- Engine mutation: appends `StructureState` and `ProcessingLineState` (`:579-611`).
- Persisted state: `structures`, `extendedSystems.valueAdded.lines`.
- Ledger/NAV: capital is reclassified from cash to equipment/structure; NAV unchanged at build.
- Invariants: structure references and line cap (`tick.ts:116-118`).

## Stage verdict

Fully functional.
