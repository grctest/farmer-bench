# Stage 3 - Suppression math and live seam

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `beneficialSuppression` | source-verified | pass |
| Reachable | `cropRelevantBeneficialSuppression` for the rootworm guild | source-verified | pass |
| Executed | `agronomy.ts#fieldPestSuppression` -> `fieldPestQuality` | source-verified | pass |
| Effective | Strongest active release; floor max(0.4, 1-0.4) = 0.6 | source-verified | pass |
| Observable | `beneficialFieldFactor` is a view only | source-verified | pass |
| Settled | Provenance visible | source-verified | pass |

**Verdict.** Pass on the settlement path.
