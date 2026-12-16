# Stage 8 - Products and quality grading

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `sell_product` (beef-calf, cull-cow), `send_to_processing`, `wean` follow-up | source-verified | pass |
| Reachable | `processorDeliveryAcceptance` requires welfare >= 50 | source-verified | pass |
| Executed | Grade derives from persisted weight, health and welfare; `beefCarcassGradeForHerd` exists | source-verified | pass |
| Effective | `weanEligibility` enforces age/weight floors; weaned premium transfers into the sale lot | source-verified | pass |
| Observable | Grade persisted on the lot; sale gate publishes blocks | source-verified | pass |
| Settled | `weanedPremiumCentsFromLot` releases premium proportionally as units sell | source-verified | pass |

**Verdict.** Partial: C-F4 (no pre-sale calf grade) remains open; the grade authority is state-derived at source.
