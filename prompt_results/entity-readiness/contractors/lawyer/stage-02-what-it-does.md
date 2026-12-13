# Stage 2 - What it actually does versus what it only records

Verdict: **Partially functional** (LAW-01: the review gate covers only some outlets; LAW-02: it is not tied to a contract).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Reply persists a verdict | `contractReviewVerdict(confidence, suggestion)` -> `clear`/`downgraded`/`blocked`; stored on the request as `contractReview` | source-verified: `src/farmbench/engine/consultation.ts:124-140,628-637` |
| Latest review read | `contractReviewFor` selects the latest resolved contract-topic request | source-verified: `consultation.ts:1250-1276` |
| Gate consumed | `contractReviewBlock` returns `CONSULT_STALE` or `CONTRACT_REVIEW_REQUIRED` | source-verified: `consultation.ts:1284-1306` |
| Live consumers | `markets.ts` (180, 763, 1003) and `market-channels.ts` (501) | source-verified: those call sites |
| Every sale outlet enforces it | **no**: no other sale/settlement registry imports `contractReviewBlock` (negotiation settlement, option settlement, co-op/direct delivery and others are un-gated) | source-verified: import search across `src/farmbench/tools` (LAW-01) |
| Review tied to the contract it concerns | **no**: any contract-topic review blocks every gated sale, regardless of contract or counterparty | source-verified: `consultation.ts:1250-1306` (LAW-02) |
| 0.84/0.03 draw shapes a real decision | yes: confidence below 0.6 or `seek_second_opinion` -> `blocked`, which refuses a sale | source-verified: `consultation.ts:124-140,555-565`; `markets.ts:180-185` |
| Fee charged with advice never materialising | no: every resolved reply has a suggestion and (for contract topic) a verdict | source-verified: `consultation.ts:527-637` |

## Notes

- The verdict is state-derived and persisted (prior LAW-05 confirmed resolved) and is consumed at real gates; the gaps are coverage and specificity.
