# Stage 8 - Cancellation, penalties and failure modes

Verdict: **Partially functional** (UN-03: the second-opinion label is a dead end; UN-06: legacy replies never expire).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Cancel non-destructive | the record is removed and the fee refunded | source-verified: `src/farmbench/engine/consultation.ts:1424-1500` |
| Fee/refund outcome defined | union_rep is refundable in full | source-verified: `consultation.ts:1424-1458` |
| Rejection codes specific | insufficient cash, duplicate, out-of-scope, horizon | source-verified: `consultation.ts:324-433` |
| Guards leave cash/NAV intact | rejections precede the ledger | source-verified: `consultation.ts:306-452` |
| No fee without advice | a resolved reply always carries a suggestion | source-verified: `consultation.ts:527-575` |
| `seek_second_opinion` recoverable | **no**: `resolveSecondOpinion` refuses union_rep -> `PRECONDITION_FAILED`, while `consultEnablingTool` names `resolve_second_opinion` | source-verified: `consultation.ts:1019-1028,1112-1128` (UN-03) |
| Legacy replies expire | **no**: `consultationIsFresh` returns true when expiry fields are absent | source-verified: `consultation.ts:1136-1152` (UN-06) |
| No early reply | Night compares the absolute arrival day | source-verified: `consultation.ts:527-545` |
