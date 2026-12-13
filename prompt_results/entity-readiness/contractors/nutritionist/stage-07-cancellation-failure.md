# Stage 7 - Cancellation, penalties and failure modes

Verdict: **Partially functional** (NUT-04: the 12,000c fee is always forfeited on cancel; NUT-06: a low-confidence plan change is marked applied with no effect).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Out-of-scope: no charge | scope check precedes the fee | source-verified: `src/farmbench/engine/consultation.ts:324-334,402-452` |
| Budget/short brief/duplicate/horizon: no charge | all checks precede the fee | source-verified: `consultation.ts:351-433` |
| No cash mint or crash | failure returns are `{ok:false, state}`; no ledger write; no throw on valid requests | source-verified: `consultation.ts:306-520` |
| Low confidence -> verification | `confidence < 0.6` -> `seek_second_opinion` | source-verified: `consultation.ts:570-575` |
| Conflict -> verification | conflict is enforced at application (`SECOND_OPINION_REQUIRED`), and the reply marks `conflictNoted` | source-verified: `consultation.ts:628-633,810-815` |
| Cancel refund | **no**: only accountant and union_rep refund; the nutritionist fee is forfeited | source-verified: `consultation.ts:1424-1458` (NUT-04) |
| Cancel standing | -1, mirroring +1 at booking | source-verified: `consultation.ts:486-508,1490-1510` |
| Disclosed | `CONSULTATION_CANCELLED` notice states the forfeiture | source-verified: `consultation.ts:1476-1488` |
| Recoverable | only by rebooking and paying again | source-verified: `consultation.ts:1412-1435` |
| No early reply | Night compares the absolute arrival day | source-verified: `consultation.ts:527-545` |
| Low-confidence apply | **no effect but consumed**: `planChange` requires confidence >= 0.6; otherwise `adviceApplied` is set and no ration changes | source-verified: `consultation.ts:820-830,898-905` (NUT-06) |

## Notes

- Every rejection is fail-safe. The recovery gaps are economic.
