# Stage 8 - Products and quality grading

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `send_to_processing`, `sell_product`, `cull_livestock` | source-verified | pass |
| Reachable | `processorDeliveryAcceptance` welfare >= 50; per-processor slot ledger | source-verified | pass |
| Executed | `beefCarcassGradeForHerd` derives grade from persisted weight/condition; grass-only cap is live | source-verified | pass |
| Effective | Higher grade earns more cash at the same weight | not re-probed | unproven |
| Observable | Grade persisted on the lot | source-verified | pass |
| Settled | Processor capacity refused before value removal (`processorSlotLedgerKey`) | source-verified | pass |

**Verdict.** Partial: grade authority is state-derived; the price-by-grade magnitude and the "disagreeing carcass-outlet weight basis" caveat (F-F4) remain.
