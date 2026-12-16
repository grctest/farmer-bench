# Stage 3 - Suppression math and live seam

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `beneficialSuppression` | source-verified | pass |
| Reachable | `cropRelevantBeneficialSuppression` filters to the crop guild (corn for gray leaf spot) | source-verified | pass |
| Executed | `agronomy.ts#fieldPestSuppression` -> `fieldPestQuality` | source-verified | pass |
| Effective | Strongest active release, floored | source-verified | pass |
| Observable | `beneficialFieldFactor` is a view only | source-verified | pass |
| Settled | Provenance visible | source-verified | pass |

**Verdict.** Pass on the settlement path (the mismatch is in the biological target, not the plumbing).
