# Findings and fixes - sorghum

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| SG-01 | Low | Catalog provenance estimate/low (`sorghum.json`). | Disclose confidence. | Positive: shown. Negative: treated as calibrated. |
| SG-02 | Low | Uptake baseline references 120 bu/ac while the ceiling is 110. | Reconcile or document the reference. | Positive: ceiling lot exports baseline removal. Negative: mid-yield lot unchanged. |
| SG-03 | Medium | 0.85 final-stand fraction does not reach yield (`crop-completion.ts`). | Apply the stand fraction for sorghum or remove the field. | Positive: realised yield reflects stand. Negative: canola unchanged. |
| SG-04 | Medium | Only `spot_elevator` lists sorghum although the prompt names co-op/CSA/food hub. | Add sorghum to the channel crop lists or correct the guide. | Positive: direct sale works. Negative: unsupported channel refuses specifically. |
| SG-05 | Low | No fixed-seed sorghum economics lane; drought-hedge value is structural, not measured. | Add a sorghum-vs-corn hot/dry-site pair to the lens harness. | Positive: sorghum beats corn on a hot dry site. Negative: corn wins on a good site. |

## Not re-reported (resolved in current source)
The explicit 0.65 Ky is selected and consumed; `waterStressKyDiagnostics` is live;
`settledLotPriceCents` is the sale authority.
