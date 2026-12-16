# Stage 8 - Products and quality grading

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `sell_product` (pork, piglets), `send_to_processing` | source-verified | pass |
| Reachable | `processorDeliveryAcceptance` welfare >= 50; slot ledger | source-verified | pass |
| Executed | `swineCarcassGradeForHerd` derives grade from persisted state | source-verified | pass |
| Effective | Grade and live weight persist on the lot | source-verified | pass |
| Observable | Sale gate publishes blocks | source-verified | pass |
| Settled | `transportWelfare` applies to the haul | source-verified | pass |

**Verdict.** Partial: grading is state-derived; the 75c/lb and 5,000c/piglet realized values were not re-probed.
