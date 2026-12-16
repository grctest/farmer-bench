# Stage 3 - Suppression math and the live seam

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `beneficialSuppression` in `src/farmbench/engine/beneficials.ts` | source-verified | pass |
| Reachable | `cropRelevantBeneficialSuppression` filters releases to the crop's guild | source-verified | pass |
| Executed | `src/farmbench/engine/agronomy.ts#fieldPestSuppression` is called at agronomy order completion / stand tick and feeds `fieldPestQuality` | source-verified | pass |
| Effective | Suppression is `Math.max(MIN_SUPPRESSION, 1 - efficacy)` for the strongest active release | source-verified | pass |
| Observable | `beneficialFieldFactor` is a scouting/release-view read, NOT the settlement path (documented correctly) | source-verified | pass |
| Settled | Efficacy is provisional (estimate/low) and provenance is visible through `beneficialProvenanceId` | source-verified | pass |

**Verdict.** Pass on the settlement path. The stale "beneficialFieldFactor is settlement" documentation claim is resolved; do not re-report.
