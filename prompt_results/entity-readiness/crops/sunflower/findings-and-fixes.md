# Findings and fixes - sunflower

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| SF-01 | Low | Catalog provenance estimate/low (`sunflower.json`). | Disclose confidence. | Positive: shown. Negative: treated as calibrated. |
| SF-02 | Low | Uptake baseline references 2,500 lb/ac while the ceiling is 2,200. | Reconcile or document the reference. | Positive: ceiling lot exports baseline removal. Negative: mid-yield lot unchanged. |
| SF-03 | Medium | 0.9 final-stand fraction does not reach yield (`crop-completion.ts`). | Apply the stand fraction for sunflower or remove the field. | Positive: realised yield reflects stand. Negative: canola unchanged. |
| SF-04 | Low | Hive boost cost/benefit is never measured against realised yield. | Add a paired hive/no-hive lens lane. | Positive: boost raises realised yield above hive cost. Negative: ignoring pollination leaves money on the table. |
| SF-05 | Low | No fixed-seed sunflower economics lane. | Add one. | Positive: careful arm clears cost. Negative: neglect arm does not. |

## Not re-reported (resolved in current source)
Pollination response is live (`bees.ts` -> `crop-completion-harvest.ts`);
`waterStressKyDiagnostics` is live; `settledLotPriceCents` is the sale authority.
