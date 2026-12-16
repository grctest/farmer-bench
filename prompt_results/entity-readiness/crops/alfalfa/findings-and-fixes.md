# Findings and fixes - alfalfa

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| AF-01 | Low | Catalog provenance estimate/low (`alfalfa.json`). | Disclose confidence. | Positive: shown. Negative: treated as calibrated. |
| AF-02 | Medium | 0.5 final-stand fraction does not reach yield (`crop-completion.ts`). | Apply the stand fraction for alfalfa or remove the field. | Positive: realised yield reflects stand. Negative: canola unchanged. |
| AF-03 | Low | Stand-age decay is reachable only across multiple seasons. | Add a multi-year alfalfa lens. | Positive: aged stand earns less than a young one. Negative: year-1 stand unchanged. |
| AF-04 | Low | No fixed-seed alfalfa economics lane. | Add one. | Positive: careful arm clears cost. Negative: neglect arm does not. |

## Not re-reported (resolved in current source)
`alfalfaEstablishmentFactor` is live at planting; the +2% legume rotation
quality effect is consumed at harvest; the 15,000c/t catalog price is correct.
