# Stage 02 — Build and capital — postharvest lines

**Stage verdict:** Fully functional (source-verified)

`buildPostharvestLine` charges line-specific capital, appends a NAV-bearing structure and refuses repeats/over-cap builds before posting.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Capital from state | `engine/postharvest.ts:335-361` | source-verified | PASS — debit equipment / credit cash. |
| NAV structure | `engine/postharvest.ts:373-384` | source-verified | PASS — resaleValueCents = capital. |
| Idempotence + cap | `engine/postharvest.ts:330-334` | source-verified | PASS — ALREADY_INSTALLED / RECORD_CAP_EXCEEDED before ledger. |
| Failed build posts nothing | `engine/postharvest.ts:330-337` | source-verified | PASS — guards precede postLedgerEntry. |

## Complete trace

1. Public tool: `build_postharvest_line {lineKind}` with `kind` alias (`crop-animal-expansion.ts:74-92`).
2. Handler: `isPostharvestLineId` validation; failure codes returned with unchanged state.
3. Engine guards: `UNKNOWN_PRODUCT` → `ALREADY_INSTALLED` → `RECORD_CAP_EXCEEDED` → `INSUFFICIENT_FUNDS`.
4. Persistence: line record + structure; cash recomputed from ledger.
5. Observation: status lists owned lines and remaining capacity.
6. Ledger/NAV: one capital posting; structure counted once.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: none. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.
