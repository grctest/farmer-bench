# Stage 2 - Housing and siting: best and worst

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | housing tool group | source-verified | pass |
| Reachable | `checkHousingCapacity`; a nonexistent/full facility is refused | source-verified (capacity helper) | pass |
| Executed | Housing assignment persists `housingId` | source-verified | pass |
| Effective | `herdWelfare` computes space from density against the cap; ventilation/water levers feed thermal reads | source-verified (welfare) / not re-probed (ventilation effect) | partial |
| Observable | `herdHousingSeams` | source-verified | pass |
| Settled | Housing cost reaches Night | not re-probed | unproven |

**Verdict.** Partial.
