# Findings and fixes - corn-soybean rotation seam

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| RS-01 | Medium | `withPlantingHistoryQuality`/`plantingRotationQuality` have no production caller, so rotation establishment quality is dead. | Call `withPlantingHistoryQuality` from `applyPlantCompletion` (or delete it and document the harvest-only model). | Positive: soybean after corn has a measurable establishment advantage. Negative: corn after corn does not. |
| RS-02 | Medium | The 40 lb/ac legume credit is flat and decoupled from the settled N balance. | Derive the credit from the soybean stand's fixation/settlement (bounded by the catalog), or document the flat design. | Positive: a failed soybean year banks less credit. Negative: a strong year keeps the full catalog credit. |
| RS-03 | Low | A same-year cover-crop row is replaced by the cash crop in field history. | Keep both rows keyed by crop and year, or document the precedence. | Positive: history shows the cover. Negative: duplicate-year records stay rejected. |

## Not re-reported (resolved in current source)
`withFieldHistory` bounds history to four rows; corn removal is debited through
`settleCropNutrientsAtHarvest`; the soybean legume credit is banked; the
continuous-corn ladder is live through `harvestedYield(..., { fieldHistory, cropId })`.
