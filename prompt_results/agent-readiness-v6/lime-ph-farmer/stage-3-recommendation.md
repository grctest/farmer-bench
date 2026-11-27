# Stage 3: Recommendation

## Verdict

**Partially functional.** recommend_lime produces per-zone t/ac; variable_rate_apply returns UNSUPPORTED_PRODUCT for lime and redirects to apply_lime rather than settling a prescription.

## Public surface and trace

- **Public tool / action:** recommend_lime (*) with field_id/fieldId, targetPh, optional bufferPh; variable_rate_apply lime redirect
- **Exact schema / aliases:** targetPh required; bufferPh optional; VRA zoneRates rejected for lime.
- **Registration & availability predicate:** observability/w3-read registries; observability-variable-rate.ts:18.
- **Handler:** limeRecommendationsByZone (soil-variable-rate.ts:173), variableRateApply (observability-variable-rate.ts:27).
- **Engine mutation:** Recommendation read only; VRA lime request returns UNSUPPORTED_PRODUCT with redirect apply_lime (:110-121).
- **Scheduler / Night caller:** N/A for recommendation.
- **Persisted state & invariants:** Management zones/prescriptions read from state.
- **Observation / alert:** Per-zone tons/acre; redirect array.
- **Ledger / NAV settlement:** No cash for recommendation.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | Recommendation + VRA tools (source-verified). |
| Reachable | Completed test/zones (source-verified). |
| Executed | Handlers live (source-verified). |
| Effective | Lime rate not settled by VRA (source-verified). |
| Observable | Redirect disclosed (source-verified). |
| Settled | No cash (source-verified). |
| Repeatable | No probe. |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| VRA lime rejection with redirect | source-verified | observability-variable-rate.ts:110-121 |
| limeRecommendationTonsPerAcre/ByZone live | source-verified | soil-variable-rate.ts:153, :173 |
| applyVariableRateToField has a field caller only in soil.ts | source-verified | soil.ts:665; no VRA lime settlement |

## Notes

No additional stage-specific notes.
