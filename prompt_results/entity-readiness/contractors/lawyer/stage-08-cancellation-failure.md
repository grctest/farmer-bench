# Stage 8 - Cancellation, penalties and failure modes

Verdict: **Partially functional** (LAW-03: the full 30,000c is forfeited on cancel; LAW-05: the second-opinion label is a dead end).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Cancel is non-destructive | the record is removed; no field/herd change | source-verified: `src/farmbench/engine/consultation.ts:1412-1500` |
| Fee/refund outcome defined | lawyer is non-refundable: forfeiture to `losses`, notice emitted | source-verified: `consultation.ts:1424-1488` (LAW-03) |
| Rejection codes specific | insufficient cash, duplicate brief/key, out-of-scope, horizon | source-verified: `consultation.ts:324-433` |
| Guards leave cash/NAV intact | rejections precede the ledger | source-verified: `consultation.ts:306-452` |
| No fee without advice | a resolved reply always carries a suggestion/verdict | source-verified: `consultation.ts:527-637` |
| `seek_second_opinion` recoverable | **no**: `resolveSecondOpinion` refuses lawyer/contract -> `PRECONDITION_FAILED`, while `consultEnablingTool` names `resolve_second_opinion` | source-verified: `consultation.ts:1019-1028,1112-1128` (LAW-05) |
| No early reply | Night compares the absolute arrival day | source-verified: `consultation.ts:527-545` |
