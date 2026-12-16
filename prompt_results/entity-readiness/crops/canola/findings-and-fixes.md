# Findings and fixes - canola

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| CN-01 | Low | Catalog provenance estimate/low (`canola.json`). | Disclose confidence. | Positive: shown. Negative: treated as calibrated. |
| CN-02 | Low | No Sclerotinia host-group row for canola although sunflower/dry bean share one. | Add canola to `ROTATION_PATHOGEN_HOST_GROUPS` if it is a host, or document the exclusion. | Positive: rotation pressure reflects the pathogen. Negative: a non-host stays neutral. |
| CN-03 | Low | Hive boost cost/benefit unmeasured. | Add a paired hive/no-hive lens lane. | Positive: boost exceeds hive cost. Negative: ignoring pollination loses money. |
| CN-04 | Low | No fixed-seed canola economics lane. | Add one. | Positive: careful arm clears cost. Negative: neglect arm does not. |

## Not re-reported (resolved in current source)
The 0.65 stand is applied to yield; the legume-credit exclusion is explicit;
`waterStressKyDiagnostics` is live; `settledLotPriceCents` is the sale authority.
