# Stage 8 - Cancellation, penalties and failure modes

Verdict: **Partially functional** (cancellation is fully functional; ACT-04 leaves the second-opinion label a dead end).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Cancelling a pending consult is non-destructive | the record is removed; ledger refund posted; no herd/crop change | source-verified: `src/farmbench/engine/consultation.ts:1424-1500` |
| Fee/refund outcome defined | accountant is refundable: full fee back | source-verified: `consultation.ts:1424-1458` |
| Insufficient cash | `INSUFFICIENT_FUNDS` before any record/ledger write | source-verified: `consultation.ts:408-414` |
| Wrong phase | dispatcher phase lock | source-verified: `src/farmbench/tools/registry/consultation.ts:39-48` |
| Duplicate id/key | `DUPLICATE_CONSULT` | source-verified: `consultation.ts:356-387` |
| Fee posts but advice silently dropped | no: a resolved reply always carries a confidence/suggestion; the projection key is quality-gated and disclosed in status | source-verified: `consultation.ts:527-680`; `tools/registry/consultation.ts:196-222` |
| Guard failures leave cash/NAV intact | rejections precede the ledger | source-verified: `consultation.ts:306-452` |
| `seek_second_opinion` recoverable | **no**: `resolveSecondOpinion` refuses `accountant`/`finance` -> `PRECONDITION_FAILED`, while `consultEnablingTool` names `resolve_second_opinion` | source-verified: `consultation.ts:1019-1028,1112-1128` (ACT-04) |
| No early reply | Night compares the absolute arrival day | source-verified: `consultation.ts:527-545` |

## Notes

- Cancellation is the best-handled path of the consult family: full refund, disclosed, no standing side effect (no accountant counterparty).
