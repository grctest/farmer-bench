# Stage 9 - When to sell, cull and price by grade: not applicable

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `cull_livestock`/live sale generic surface | source-verified | pass |
| Reachable | No product/grade for a dog; sale of a live dog is a transfer, not a graded sale | source-verified (no product path) | pass |
| Executed | Sale attempt cannot mint a graded dog product | source-verified | pass |
| Effective | Replacement decision priced at 40,000c acquisition | source-verified | pass |
| Observable | Gate publishes no dog grade | source-verified | pass |
| Settled | No cash for a dog except a legitimate live transfer; `transportWelfare` applies only to a live transfer | source-verified | pass |

**Verdict.** Pass with a caveat: the absence of a graded sale is enforced by having no product definition, not by an explicit `NOT_APPLICABLE` code. An explicit rejection code would be clearer (see findings GD-F3).
