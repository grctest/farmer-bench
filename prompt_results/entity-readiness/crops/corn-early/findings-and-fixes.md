# Findings and fixes - corn_early

All findings source-verified; none runtime-probed.

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| CE-01 | Low | Catalog provenance is estimate/fs25_reference at low confidence (`corn_early.json`). | Surface provenance in `get_crop_guide`; keep magnitudes provisional. | Positive: guide discloses confidence. Negative: a report treats values as calibrated. |
| CE-02 | resolved | The prompt caveat says early corn inherits full-season slopes; current source has its own slope entry. | none (record resolution) | Positive: `PLANTING_SLOPES.corn_early.optimalDay` is 115. Negative: an alias to corn's 121 fails. |
| CE-03 | Medium | Non-RMA day-155 claim contradicts `RMA_CROP_PROFILES.corn_early` (RMA prices, APH 187.2, PP factor 0.55, day 155). | Add `corn_early: 155` to `NON_RMA_FINAL_PLANTING_DAYS` and remove its RMA profile, or correct the documented claim. | Positive: `finalPlantingDayForCrop('corn_early')` matches one authority. Negative: an insurance claim cannot be prevented-planted for a non-RMA crop. |
| CE-04b | Low | The nutrient uptake baseline is corn's 200 bu/ac reference, not the 195 bu/ac early ceiling. | Derive the baseline reference from the crop row or document the shared reference. | Positive: a ceiling-yield lot exports at least baseline removal. Negative: a mid-yield lot is unchanged. |
| CE-05 | Low | Maturity delta (-8 days) is expressed through catalog GDD only; there is no explicit maturity-days field consumed by phenology. | Document the GDD delta as the maturity authority or add a consumed field. | Positive: field status shows the shorter season. Negative: an agent assumes an 8-day shift from a label. |

## Not re-reported (resolved in current source)
`waterStressKyDiagnostics` is live; `settledLotPriceCents` is the sale authority;
`MULCH_BONUS_CROPS` is consumed at harvest.
