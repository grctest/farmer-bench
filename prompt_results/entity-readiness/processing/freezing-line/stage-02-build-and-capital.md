# Stage 02 — Build and capital — freezing line

**Stage verdict:** Fully functional (source-verified)

`buildProcessingLine` charges 5,600,000¢ from state, appends a NAV-bearing structure and refuses a repeat before posting; a failed build posts nothing.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Capital charge from state | `engine/value-added-processing.ts#buildProcessingLine:518-555` | source-verified | PASS — `INSUFFICIENT_FUNDS` before `postLedgerEntry`; cash recomputed via `accountBalanceCents`. |
| NAV-bearing structure | `engine/value-added-processing.ts#buildProcessingLine:539-546` | source-verified | PASS — `resaleValueCents: capitalCents`, capacity `kg/day`, included in `scoring.ts#computeNav` `structures`. |
| Idempotence | `engine/value-added-processing.ts#buildProcessingLine:512-514` | source-verified | PASS — `ALREADY_INSTALLED` precedes the ledger post. |
| Six-line cap | `engine/value-added-processing.ts#buildProcessingLine:515-517` | source-verified | PASS — `RECORD_CAP_EXCEEDED`. |

## Complete trace

1. Public tool/action: `build_processing_line` (`domain: field_work`, `action: build_processing_line`, `phase: 'M/A/E'`); alias keys `kind`/`lineKind` via `stringArgAny`; required `kind`.
2. Registration: `valueAddedToolEntries` order 144.2; schema generated; registered name asserted unique in `TOOL_REGISTRY` (`registry.ts:637-642`).
3. Handler: `isProcessingLineId(kind)` gate → `buildProcessingLine(state, kind, state.clock)`; failures return the original state unchanged.
4. Engine mutation: ledger debit `equipment` / credit `cash`, append `StructureState`, append `ProcessingLineState`, recompute `finance.cashCents`.
5. Scheduler/Night: none — build is synchronous. Persisted state/invariants: cash non-negative (`INSUFFICIENT_FUNDS`), one line per kind, six-line cap; `assertStateInvariants` sees one structure per line.
6. Observation/alert: `get_value_added_status` lists the new line; ledger/NAV settlement posts once; repeat is rejected without a second id.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs are cross-referenced in the matrix above; every material claim is labelled `source-verified` (direct current-source read) or, where noted, `historical` from the dated predecessor pack. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.
