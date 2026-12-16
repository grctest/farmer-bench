# Findings and fixes - dry_bean

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| DB-01 | Low | Catalog provenance estimate/low (`dry_bean.json`). | Disclose confidence. | Positive: shown. Negative: treated as calibrated. |
| DB-02 | Medium | 0.875 final-stand fraction does not reach yield (`crop-completion.ts`). | Apply the stand fraction for dry bean or remove the field. | Positive: realised yield reflects stand. Negative: canola unchanged. |
| DB-03 | Low | No fixed-seed dry-bean economics lane. | Add one. | Positive: careful arm clears cost. Negative: neglect arm does not. |
| DB-04 | Low | Sclerotinia pressure from a prior sunflower year is modelled, but its NAV/cost consequence is unmeasured. | Add a paired rotation lens (bean after sunflower vs after corn). | Positive: after-sunflower arm earns less. Negative: after-corn arm unchanged. |

## Not re-reported (resolved in current source)
The cross-year/crop-scoped harvest-window gate is in
`src/farmbench/tools/registry-work-order-harvest.ts`; dry-bean rotation pathogen
grouping is live in `crop-quality.ts`.
