# Stage 7 - Cancellation, penalties and failure modes

Verdict: **Partially functional** (AGR-02: the fee is always forfeited on cancel).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Out-of-scope topic: no charge | scope check precedes the fee | source-verified: `src/farmbench/engine/consultation.ts:324-334,402-452` |
| Budget/short brief/duplicate/horizon: no charge | all checks precede the fee | source-verified: `consultation.ts:351-433` |
| No cash mint or crash | failure returns are `{ok:false, state}`; no ledger write; no throw on valid requests | source-verified: `consultation.ts:306-520` |
| Low confidence -> verification | `confidence < 0.6` -> `seek_second_opinion` | source-verified: `consultation.ts:570-575` |
| Conflict -> verification | **partial**: only treat/change_plan are converted; investigate/no_action are not (AGR-03) | source-verified: `consultation.ts:628-633` |
| Cancellation refund | **no**: only accountant and union_rep are refundable; agronomist fee is forfeited to `losses` | source-verified: `consultation.ts:1424-1458` (AGR-02) |
| Cancellation standing | -1 for agronomist and crop_consultant, mirroring +1 at booking | source-verified: `consultation.ts:486-497,1490-1510` |
| Disclosed | `CONSULTATION_CANCELLED` notice states the forfeiture | source-verified: `consultation.ts:1476-1488` |
| Recoverable | only by rebooking and paying again; resolved records cannot be cancelled | source-verified: `consultation.ts:1412-1435` |
| No early reply | Night compares the absolute arrival day | source-verified: `consultation.ts:527-545` |

## Notes

- Every failure path is non-destructive; the economic recovery gaps are AGR-01/AGR-02.
