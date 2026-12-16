# Findings and fixes - oats

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| OA-01 | Low | Catalog provenance estimate/low (`oats.json`). | Disclose confidence in `get_crop_guide`. | Positive: shown. Negative: treated as calibrated. |
| OA-02 | Medium | 0.85 final-stand fraction does not reach yield (`crop-completion.ts` applies only canola). | Apply the catalog stand fraction for oats or remove the field. | Positive: realised yield reflects stand. Negative: canola unchanged. |
| OA-03 | Low | Harvest window advisory only. | Document the policy in the crop guide. | Positive: agent knows. Negative: assumes refusal. |
| OA-04 | Medium | No co-op or CSA oats outlet in the market catalog despite the prompt naming them. | Add oats to the channel crop lists in `markets.json` or correct the guide. | Positive: oats can sell direct. Negative: unsupported channel returns a specific refusal. |
| OA-05 | Low | Uptake baseline references 100 bu/ac while the ceiling is 90. | Reconcile the reference or document it. | Positive: ceiling lot exports baseline removal. Negative: mid-yield lot unchanged. |
| OA-06 | Low | No fixed-seed oats economics lane. | Add one. | Positive: careful arm clears cost. Negative: neglect arm does not. |

## Not re-reported (resolved in current source)
`waterStressKyDiagnostics` live; `settledLotPriceCents` sale authority;
grain handling resolves oats' 32 lb/bu profile.
