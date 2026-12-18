# Stage 2 — Quality: does `maltingBarleyQuality` compute the spec from real crop state?

## What the docs say

- `lat.md/crops.md:104-110` (Crop quality and rotation memory): `maltingBarleyQuality`
  grades specialty lots, reads the 9–12.5% protein band, and rotation history prices
  pathogen/weed pressure through `refinedRotationQualityFactor`.
- `lat.md/crop-operations.md:23-25` (Nutrient uptake and settlement):
  `barleyProteinPctFromNitrogen` links the N program to quality, with top-dress N
  weighted 1.6 and side-dress 1.2, feeding the malting band.

## What the code actually does

`src/farmbench/engine/crop-quality.ts#maltingBarleyQuality` (lines 1929-1979) accepts
`proteinPct`, `moisturePct`, `germinationPct`, optional `cumulativeQuality`, `donRiskPct`
and `fusariumRejected`. It rejects protein outside `MALTING_PROTEIN_BAND_PCT`
(`{min: 9, max: 12.5}`, line 1903), moisture above 13.5, germination below 95,
Fusarium/DON ≥ 50, and requires `cumulativeQuality ≥ 0.75`; it returns
`grade: 'malting' | 'feed'`, a `valueFactor` (0.95-1.08 in spec) and a `reason`.

Live-caller chain (all three callers are production code):

- `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` (line 992)
  calls it at harvest with:
  - protein from `field.proteinInputs` (`barleyProteinPctFromNitrogen`,
    `src/farmbench/engine/crop-nutrients.ts:129-147`);
  - moisture from the weather/drydown estimate (`estimateHarvestMoisture`, line 755);
  - germination from `resolvedSeedGerminationPct(resolvedSeedLotForHarvest(...), clock)`
    (`src/farmbench/engine/crop-completion.ts:365-399`);
  - `cumulativeQuality: stand.cumulativeQuality` (the geometric daily quality product,
    which includes `refinedRotationQualityFactor` from
    `src/farmbench/engine/agronomy.ts:2038-2046`).
  The result sets `maltingFactor` (lot value) and `maltingGrade`, which enters
  `worstGrade([...])` for the lot grade (`crop-completion-harvest.ts:1446-1464`).
- `src/farmbench/engine/crop-quality.ts#cropQualityRefusal` (line 2387) calls it in the
  shared sale refusal matrix consumed by
  `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (line 526).
- `src/farmbench/engine/specialty-contracts.ts#maltingContractClaimStatus` (line 481)
  calls it for contract claims, consumed by
  `src/farmbench/tools/registry/markets-specialty.ts:1455` and
  `src/farmbench/tools/registry/logistics.ts:1833`.

So this is not a displayed label: the result stamps the lot grade and value at harvest
and gates settlement afterwards.

## What works / what is broken / fix

- Works: protein, moisture, DON/Fusarium and cumulative quality are real persisted
  inputs; the band matches the docs; the same helper decides harvest grade and sale claim.
- Broken or weak:
  1. **Germination is not a property of the harvested grain.** It is the planted seed
     lot's germination (default 92 for certified dealer seed,
     `src/farmbench/engine/input-market.ts:539-593`), decayed only by seed storage and
     age. With the default seed order the harvest germination is 92 < 95, so a default
     malting attempt can never pass; the caller can also declare `germinationPct` on
     `order_input` (`src/farmbench/tools/registry/inputs.ts:285-349`). In-season frost,
     sprout, rain or disease never change it.
  2. **Harvest grade and lot moisture can disagree.** The quality gate uses
     `harvestMoisturePct`, but the lot stores `settledHarvestMoisturePct` =
     harvest moisture + excess-N drydown uplift (`crop-completion-harvest.ts:755-776`),
     so a lot can earn a malting grade at 13.4% and later fail the claim at 13.6%.
  3. **Only synthetic N builds the protein spec.** `applyFertilizerWorkOrder`
     (`src/farmbench/engine/crop-operations.ts:613-673`) writes `proteinInputs` only for
     a nitrogen fertilizer product applied while a barley stand exists. Manure,
     legume credits, mineralised soil N and pre-plant N never produce a spec, so an
     organic or pre-plant-only program is forced to `maltingFactor 0.7` / feed
     (`crop-completion-harvest.ts:1003-1007`).

- Fix: derive harvest germination from the harvested stand (or persist a measured lot
  germination and decay it), use the settled moisture for the quality gate, and credit
  all nitrogen supply (or state in the terms that only in-season synthetic N counts).
