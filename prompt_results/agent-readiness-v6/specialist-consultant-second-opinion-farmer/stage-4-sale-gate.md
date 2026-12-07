# Stage 4 - Sale gate

`contractReviewBlock` blocks a sale until a fresh review exists, with a specific enabling tool.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | Sale tools return the block code and `enablingTool` |
| Reachable | Pass | A resolved contract-topic consult creates a verdict (`consultation.ts:642-644`) |
| Executed | Pass | [[src/farmbench/engine/consultation.ts#contractReviewBlock]] called at `markets.ts:168,706,940`, `market-channels.ts:448` |
| Effective | Pass | `blocked` or stale verdict returns a non-null block; the sale handler returns before consuming inventory |
| Scoped to the contract | **Fail** | `contractReviewFor` takes the latest contract-topic reply globally (`consultation.ts:1250-1276`); every sale outlet consults it |
| Observable | Pass | Reason and `enablingTool: manage_consultation` returned |

## Trace

- Engine: `contractReviewVerdict` maps confidence/suggestion to clear/downgraded/blocked (`consultation.ts:124-133`).
- Handler: sale paths in `markets.ts`, `market-channels.ts`.
- Persisted state: `ConsultationRecord.contractReview`.
- Ledger/NAV: a blocked sale posts nothing; a clear sale settles normally.
- Source symbol: [[src/farmbench/engine/consultation.ts#contractReviewBlock]]. Evidence class: **source-verified**.

The gate is live but over-broad (F111-02).
