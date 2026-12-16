# Stage 8 - Products and quality grading

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `send_to_processing`, `sell_product` (meat-chicken), `cull_livestock` | source-verified | pass |
| Reachable | `processorDeliveryAcceptance` requires welfare >= `WELFARE_MINIMUM_STANDARD` (50) | source-verified | pass |
| Executed | `src/farmbench/engine/livestock-processing.ts#meatChickenGrade` is the single grade authority from persisted weight, health, welfare, disease/quarantine and state-derived FCR | source-verified | pass |
| Effective | Poor FCR caps grade (>=2.6 -> C, >=2.2 -> at most B); disease/quarantine/welfare<50 -> processing | source-verified | pass |
| Observable | Grade is persisted on the lot; `transportWelfare` applies to hauling | source-verified | pass |
| Settled | Value realised only at sale; `enterpriseDailyOutput` returns `live_sale_only` with zero daily units for broiler | source-verified | pass |
| Repeatable | Grade cannot be caller-forged (weight/health/FCR are inputs from state) | source-verified | pass |

**Verdict.** Pass at source for the grade authority and live-sale-only value realization. Realized cents/lb by grade was not re-probed.
