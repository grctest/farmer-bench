# Stage 9 - When to sell and price by quality

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `cull_livestock`, processing and live-sale outlets | source-verified | pass |
| Reachable | `cullClassForHerd` marks a broiler `ready` at >= 85% of the 3.5 kg market weight and not sick, else `not_ready` with months-late up to 12 | source-verified | pass |
| Executed | Sale gate applies standstill/quarantine/withdrawal/clinical-sickness before head removal | source-verified | pass |
| Effective | Grade from `meatChickenGrade` drives the outlet price; a diseased or withdrawn batch cannot ship as premium | source-verified (grade) / not re-probed (price) | partial |
| Observable | `liveHeadSaleGateBlock` publishes the countdown and cause | source-verified | pass |
| Settled | `removeHeadAndValue` throws unless removed + remaining == starting | source-verified | pass |

**Verdict.** Partial: readiness and grade are persisted-truth driven; the price-per-grade magnitude was not re-probed.
