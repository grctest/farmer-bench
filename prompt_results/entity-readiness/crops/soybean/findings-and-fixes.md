# Findings and fixes - soybean

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| SB-01 | Low | Catalog provenance estimate/low (`soybean.json`). | Disclose provenance in `get_crop_guide`. | Positive: confidence shown. Negative: treated as calibrated. |
| SB-02 | Low | Documented +2% legume rotation bonus vs a `-0.05` implemented offset. | Align the doc with `refinedRotationQualityFactor` or change the offset to 0.02. | Positive: soybean-before-corn quality delta equals the published figure. Negative: a canola successor stays ineligible. |
| SB-03 | Medium | 0.875 final-stand fraction does not reach yield (`crop-completion.ts` applies only canola). | Apply `crop.planting.typical_final_stand_fraction` for soybean or delete the misleading field. | Positive: realised soybean yield reflects the stand haircut. Negative: canola's existing haircut is unchanged. |
| SB-04 | Low | Economic viability unproven; no soybean-only fixed-seed lane. | Add a soybean-only lens lane. | Positive: careful arm beats neglect. Negative: a no-op arm does not. |

## Not re-reported (resolved in current source)
- `waterStressFactor` diagnostics are live through `waterStressKyDiagnostics`.
- Caller sale prices are overridden by `settledLotPriceCents`.
- `MULCH_BONUS_CROPS` is consumed at harvest (soybean membership must not be assumed; see guardrail).
