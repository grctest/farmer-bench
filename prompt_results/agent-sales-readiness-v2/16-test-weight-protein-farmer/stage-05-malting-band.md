# Stage 5 - Malting band

Find live callers of `maltingBarleyQuality`; does a malting-qualifying band pay
more at settlement?

## Trace

`maltingBarleyQuality` (`src/farmbench/engine/crop-quality.ts:1888`) accepts
protein 9-12.5% (`MALTING_PROTEIN_BAND_PCT`, `:1862`), moisture <= 13.5, germination
>= 95, quality >= 0.75, and rejects DON >= 50. It returns grade `malting` or
`feed` plus a `valueFactor` (`:1928-1936`).

Live callers: `crop-completion-harvest.ts:773` (sets `maltingGrade` and
`maltingFactor`) and `crop-quality.ts:2334` (refusal check when the lot is already
`malting`).

Where the premium is paid:

- Contract/channel paths: `MALTING_PREMIUM_CENTS_PER_BU` (150) at
  `tools/registry/markets-specialty.ts:1524` and `tools/registry/logistics.ts:1796`;
  feed discount 40 at `:1522` and `:1799`.
- `sell_spot`: **no malting premium**. `GRADE_DISCOUNTS` gives `malting` 0 and
  `US No. 1` 0 (`grade-discounts.ts:29,33`), so a malting lot settles at the same
  rate as a No. 1 lot. It does avoid the 12% `feed` haircut (`:40`).

The harvest `maltingFactor` is folded into the lot's settled value factor
(`maltingFactor` -> `settledValueFactor` used at harvest), so within-band protein
can still move lot value, but that value is capped by the market quote at
`settledLotPriceCents` (`market-sale-paths.ts:687-700`).

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Acceptance band | protein 9-12.5 | crop-quality.ts:1862, 1918-1927 | source-verified |
| Callers | harvest; refusal | crop-completion-harvest.ts:773; crop-quality.ts:2334 | source-verified |
| Premium | 150c/bu on contract paths | markets-specialty.ts:1524; logistics.ts:1796 | source-verified |
| Spot rate | malting = US No. 1 = 0 | grade-discounts.ts:29,33 | source-verified |
| Feed penalty | 12% | grade-discounts.ts:40 | source-verified |

## Assessment

The band matters (malting vs feed), but the malting *premium* is absent at spot (F16-2).
