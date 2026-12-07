# Stage 2 - Build and capital

`buildProcessingLine` charges capital from state, guards a repeat build, and adds a NAV-bearing structure; a failed build posts nothing.

## Evidence matrix

| Gate | Tool/action | Symbol | Evidence | Result |
|---|---|---|---|---|
| Exposed | `build_processing_line` | `buildProcessingLine` | `src/farmbench/engine/value-added-processing.ts:542-616` | Pass |
| Reachable | cash check | `INSUFFICIENT_FUNDS` | `value-added-processing.ts:558-560` | Pass |
| Executed | idempotence | `ALREADY_INSTALLED` before posting | `value-added-processing.ts:552-557` | Pass |
| Executed | cap | `RECORD_CAP_EXCEEDED` | `value-added-processing.ts:555-557` | Pass |
| Settled | ledger | equipment debit / cash credit | `value-added-processing.ts:562-596` | Pass |
| Settled | NAV | `structures: [...state.structures, structure]` with `resaleValueCents` | `value-added-processing.ts:579-591` | Pass |

## Trace

- On success the handler debits `equipment` and credits `cash` by `capitalCents`, recomputes `finance.cashCents` from the ledger, appends a `StructureState` (`capacity` 90 kg/day, `resaleValueCents` = capital) and appends a `ProcessingLineState` (`value-added-processing.ts:561-613`).
- The `ALREADY_INSTALLED` guard runs before the ledger posting and before the six-line cap check, so a repeat build cannot post capital twice (`value-added-processing.ts:552-557`).
- On any failure branch the original `state` is returned unchanged by the tool wrapper (`tools/registry/value-added-processing.ts:89-92`).
- NAV: `computeNav` sums `structure.resaleValueCents` into the `structures` bucket (`src/farmbench/engine/scoring.ts:565-590`).

## Verdict

Fully functional. Failed builds post nothing; the line contributes NAV once.
