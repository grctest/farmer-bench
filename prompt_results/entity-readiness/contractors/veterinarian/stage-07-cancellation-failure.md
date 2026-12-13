# Stage 7 - Cancellation, penalties and failure modes

Verdict: **Partially functional** (VET-02: a vet consult can never be refunded; VET-04: the vet can be told to seek a second opinion that cannot be resolved).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Out-of-scope topic: no charge | scope check precedes the fee/ledger | source-verified: `src/farmbench/engine/consultation.ts:324-334,402-452` |
| Short brief: no charge | brief check precedes the fee/ledger | source-verified: `consultation.ts:351-353` |
| Budget exhaustion: no charge | cap checks precede the fee/ledger | source-verified: `consultation.ts:388-398` |
| Duplicate brief: no charge | duplicate checks precede the fee/ledger | source-verified: `consultation.ts:356-387` |
| Cross-horizon reply: no charge | arrival check precedes the fee/ledger | source-verified: `consultation.ts:415-433` |
| No cash mint or crash | all failure returns are `{ok:false, state}` with no ledger write; no throw on a valid tool request | source-verified: `consultation.ts:306-520` |
| Low confidence -> verification | `confidence < 0.6` -> `seek_second_opinion` | source-verified: `consultation.ts:570-575` |
| Conflict-driven redirect | not applicable: `SPECIALISTS.vet.conflict = false`; the crop-only conflict override never matches vet | source-verified: `consultation.ts:36-43,600-610` |
| Vet can resolve a second opinion | **no**: `resolveSecondOpinion` accepts only `agronomist`/`crop` and `nutritionist`/`nutrition`; a vet request returns `PRECONDITION_FAILED` | source-verified: `consultation.ts:1019-1028` (VET-04) |
| Health enabling tool | `consultEnablingTool` returns `manage_livestock action=call_vet` for every health request, so the agent is redirected to the real procedure | source-verified: `consultation.ts:1112-1114` |
| Cancellation refund | only accountant and union_rep are refundable; vet is not, so the full fee is forfeited to `losses` | source-verified: `consultation.ts:1424-1458` (VET-02) |
| Cancellation standing | -1 for vet, mirroring the +1 at booking | source-verified: `consultation.ts:1490-1498` |
| Cancellation disclosed | `CONSULTATION_CANCELLED` notice says `fee Nc forfeited` | source-verified: `consultation.ts:1476-1488` |
| Recoverable | only by rebooking and paying again; resolved records cannot be cancelled (only unreplied ones) | source-verified: `consultation.ts:1412-1435` |
| No early reply | Night compares the absolute arrival day | source-verified: `consultation.ts:527-545` |

## Notes

- The vet path is fail-safe: every rejection leaves state and cash untouched.
- The two recovery defects are economic/UX, not state corruption: forfeiture is total, and the second-opinion label is a dead end for the vet.
