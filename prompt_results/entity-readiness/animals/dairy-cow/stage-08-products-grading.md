# Stage 8 - Products and quality grading

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `manage_dairy` collect; `sell_product` milk; `send_to_processing` | source-verified | pass |
| Reachable | Milk sale gate via `milkOutletBlock` and bulk tank observation | source-verified | pass |
| Executed | `milkGrade` derives premium/standard/utility from net multiplier and reasons; `milkSccDiscountFactor` applies SCC bands | source-verified | pass |
| Effective | Components from `deriveMilkComponents`; Class III and component prices from the calibrated table | source-verified (symbols) / not re-probed (numbers) | partial |
| Observable | Grade, multiplier and reasons returned; SCC thresholds published | source-verified | pass |
| Settled | Temperature/withdrawal reasons block before grading | source-verified | pass |

**Verdict.** Partial: DC-02 (SCC discount/limit tables) remains open; the outlet gate is single-authority at source.
