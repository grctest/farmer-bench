# Mycotoxin and grade

Docs basis: `lat.md/crops.md#Crop quality and rotation memory`,
`lat.md/crop-operations.md#Hauling and storage`, `lat.md/marketing-channels.md#Unit-aware
crop sale routing`. Source: `src/farmbench/engine/drying.ts`,
`src/farmbench/engine/crop-quality.ts`, `src/farmbench/engine/market-sale-paths.ts`.
Runtime: `/tmp/opencode/probe-spoil.ts`.

## Risk index

`drying.ts#mycotoxinRiskIndex(moisturePct, grainTemperatureC, storageHours, context?)`
computes `wetness x warmth x hours x mould coefficient`, clamped to 0..100, where wetness
starts at 14% moisture and warmth at 10 C. An aeration equilibrium moisture can only
*lower* the effective moisture (`min(lot moisture, equilibrium)`), and `donAdjustedMycotoxinRisk`
composes a persisted DON risk so a cool dry bin cannot hide a field risk.

Runtime:

| Input | Index |
|---|---|
| 14% / 25 C / 100 h | 0 |
| 24% / 25 C / 100 h | 100 (cap) |
| 24% / 69 C / 1,000,000 h | 100 |
| 24% / 25 C / 100 h with equilibrium 15% | 30 (lowered) |
| 14% / 25 C / 100 h with DON risk 80 | 80 (raised) |

Invalid moisture (>100) or temperature (>70/-40) raise `RangeError`.

## The grade gate

`drying.ts#effectiveGradeForLot` is the single sale-grade gate. It starts from the lot's
persisted grade (or `US No. 1`), then applies, in order: a persisted `refusalReason` ->
`sample`; `cropQualityRefusal` (moisture/DON/germination); bruise and chilling ceilings; and
finally the co-stored mycotoxin risk with contagion. A risk at or above
`SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` (50) grades the lot `sample`.

Runtime:

- 24% moisture / 30 C / 100 h -> `sample`;
- 13% / 10 C / 0 h -> `US No. 1`;
- a persisted refusal reason -> `sample`;
- 22% / 25 C / 20 h with a 100-risk mate -> `sample`, while the same lot with no mates is
  `US No. 1`;
- a caller-supplied `sample` grade cannot be upgraded.

Every grain outlet (spot, elevator, direct, limit-order fill) calls the same
`market-sale-paths.ts#settledLotPriceCents`, which re-applies DON/germination/bruise/moisture
caps itself, so a caller grade label cannot clear a persisted quality fact.

## Grade aging

`advanceStoredCropQuality` keeps grades monotone: forage downgrades `US No. 1` to
`US No. 2` past 5% loss and to `sample` past 12%; flower decay never improves a grade
(index only moves toward `cull`). The real Night tick on the wet corn lot aged it from
`US No. 1` to `feed`.
