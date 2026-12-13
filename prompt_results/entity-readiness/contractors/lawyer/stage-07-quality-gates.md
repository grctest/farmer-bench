# Stage 7 - Service quality and gates

Verdict: **Partially functional** (LAW-01, LAW-02).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Accuracy/bias draw applied | confidence from 0.84/0.03 and the seeded draw; briefQuality bounded | source-verified: `src/farmbench/engine/consultation.ts:555-565` |
| A low roll degrades the review | confidence < 0.6 or `seek_second_opinion` -> verdict `blocked` | source-verified: `consultation.ts:124-140,570-575` |
| Poor draw changes an outcome, not a label | `contractReviewBlock` refuses the gated sale with `CONTRACT_REVIEW_REQUIRED` | source-verified: `consultation.ts:1284-1306`; `src/farmbench/tools/registry/markets.ts:180-185` |
| Counterparty classification feeds it | `counterpartyKind` classifies the counterparty; `COUNTERPARTY` has no lawyer key | source-verified: `src/farmbench/engine/negotiation.ts:31-40`; `reputation.ts:18-41` |
| Lien-release guard | `lienSaleGuard` is a separate gate on the same sale paths | source-verified: `src/farmbench/engine/lender.ts:846-880` |
| Gate covers every outlet | **no** (LAW-01) | source-verified: import search |
| Gate scoped to the reviewed contract | **no** (LAW-02) | source-verified: `consultation.ts:1250-1306` |

## Notes

- The review gate is real and consequential on the paths that use it; the quality signal is a coarse verdict (clear/downgraded/blocked), and `downgraded` has no gate effect (`contractReviewBlock` only blocks `blocked` and stale) - LAW-07.
