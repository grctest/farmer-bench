# Stage 2 — Source table

**Question:** does `PUBLISHED_ADVICE_SOURCES` carry real accuracy, bias and lag
values?

## What the source shows

`src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` has eight rows:

| id | accuracy | bias | cost | lag |
|---|---|---|---|---|
| neighbour_coffee | 0.55 | 0.08 | 0 | 1 |
| extension_bulletin | 0.78 | 0.02 | 0 | 3 |
| crop_consultant | 0.86 | 0.12 | 15,000 | 1 |
| herd_veterinarian | 0.9 | 0.04 | 25,000 | 1 |
| farm_lender | 0.72 | 0.15 | 0 | 2 |
| equipment_dealer | 0.65 | 0.2 | 0 | 0 |
| market_analyst | 0.6 | 0.1 | 50,000 | 1 |
| paid_weather_service | 0.82 | 0.01 | 2,000 | 0 |

`adviceSource(id)` throws `RangeError` on an unknown id. The doc comment states
accuracy and bias are provisional and unverified but explicit; `sellsRecommendation`
marks the sources with an incentive to push product.

## Verdict

**Works with a provenance gap.** Values are real and differentiated, not
constants, but they are unregistered estimates with no calibration band.

## Evidence

Source-verified: `engine/info-network.ts#PUBLISHED_ADVICE_SOURCES`,
`#adviceSource`.
