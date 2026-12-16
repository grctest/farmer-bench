# Stage 3 - Suppression math and live seam

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `beneficialSuppression` | source-verified | pass |
| Reachable | `cropRelevantBeneficialSuppression` respects the crop guild for both targets | source-verified | pass |
| Executed | `agronomy.ts#fieldPestSuppression` -> `fieldPestQuality` | source-verified | pass |
| Effective | Floor `max(0.4, 1 - efficacy)`; strongest active release drives it | source-verified | pass |
| Observable | `beneficialFieldFactor` is a view, not settlement (correctly documented) | source-verified | pass |
| Settled | Efficacy provisional with visible provenance | source-verified | pass |

**Verdict.** Pass on the settlement path.
