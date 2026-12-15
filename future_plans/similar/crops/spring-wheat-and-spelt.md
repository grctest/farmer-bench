# Spring wheat and spelt (crop)

Status: proposed, not implemented.
Priority: P3.
Group: similar.
Related: [cereal-rye.md](./cereal-rye.md), [triticale.md](./triticale.md), [grass-hay.md](./grass-hay.md).

## Why Iowa

Iowa's wheat is overwhelmingly winter wheat, but a spring wheat or spelt
enterprise appears on organic and market farms, on milling operations that
want an identity-preserved grain, and on livestock farms that feed hulled
small grain. Spelt is a hulled wheat valued for feed, flour and straw. The
Iowa presence is niche, which is why this is P3, but both are real crops that
the benchmark currently cannot plant: `CROP_IDS` in `catalog/schemas.ts` has
a single `winter_wheat` entry and the crop catalog has one
`winter_wheat.json` profile.

What the benchmark cannot test today: a spring-planted small grain with no
vernalization requirement, a hulled grain whose seed mass is mostly hull, and
a milling or livestock-feed market instead of a spot elevator sale.

## Fit with the current system

- Reuses the annual crop path: `catalog/data/crops/winter_wheat.json` as shape
  template, `CROP_IDS`/`CropCatalogSchema` (`catalog/schemas.ts`), and
  `loadCropCatalog`/`parseCropCatalog` (`catalog/crops.ts`).
- Reuses phenology: `engine/phenology.ts#createCropStand`, `stageForGdd`,
  `vernalizationProgress` and `photoperiodFactor`. Winter wheat is the only crop
  with `vernalization_included: true` and the only light-sensitive long-day
  crop; spring wheat and spelt carry `vernalization_included: false` and must
  not route through the winter-wheat vernalization branch in `engine/agronomy.ts`.
- Reuses planting timing: `engine/timing-curves.ts#PLANTING_SLOPES`,
  `calibratedPlantingYieldFactor`, `calibratedPlantingSoilTempGate` and
  `finalPlantingCoverage` for a spring window.
- Reuses the straw-bedding product, the feed catalog
  (`catalog/data/products/feed.json`), and the `direct_local`/`direct_csa`
  channels (`catalog/data/markets/markets.json`, `engine/direct-channels.ts`).
- Reuses small-grain yield and quality: `engine/yield.ts` already maps
  `spring_wheat` into the `small_grain` water-stress group, and
  `engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` lists it in
  `sorghum_small_grain` alongside `ROTATION_INTERVAL_YEARS`.
- Reuses harvest and post-harvest: `engine/harvest.ts`, the wheat test weight in
  `core/units.ts`, `engine/postharvest.ts` (`spring_wheat: 'wheat'`) and
  `engine/crop-completion.ts` small-grain residue and bushel weights.
- Genuinely new: `spring_wheat` and `spelt` entries in `CROP_IDS`, two catalog
  JSON files, a cardinality change in `CropCatalogSchema` (17 upward), seed
  SKUs, a hulled-grain handling row, and milling product rows.

Closest existing analogue: winter wheat. It is not a relabel: winter wheat is
fall-planted, vernalizing and long-day, harvested the next July, while spring
wheat and spelt are spring-planted, non-vernalizing, earlier-harvested grains
with different protein targets and end uses.

## Agronomy or husbandry requirements

Crops:

- Ground and climate: best on well-drained loam; spring wheat is less winter-hardy than winter wheat but avoids heaving and winter kill, and spelt's hull protects the kernel on poorer soils (`estimate`).
- Calendar: plant early spring (March-April) as soon as the seedbed is workable; harvest in July-August. Spring wheat needs to beat summer heat during grain fill.
- Nutrients and water: moderate N (about 60-100 lb/ac `estimate`), with protein responding to N and later applications; P/K maintenance.
- Rotation, pests and disease: shares rust, Fusarium head blight and ergot with other small grains and joins the `sorghum_small_grain` host group. Good predecessor for soybean.
- Harvest form: combine for grain, plus straw. Spelt is hulled, so threshing leaves the kernel in the hull and further dehulling is needed before milling.

## Implementation proposal

1. Data-only stage:
   - `catalog/schemas.ts`: append `spring_wheat` and `spelt` to `CROP_IDS`, and raise `CropCatalogSchema` `crops` `minItems`/`maxItems` from 17 to 19.
   - `catalog/data/crops/spring_wheat.json` and `spelt.json`: spring planting window, July-August harvest, GDD with `vernalization_included: false`, seed rates, yield ceiling, base price and provenance (`estimate`/low).
   - `catalog/data/crops/README.md`: two rows.
   - `catalog/data/products/seed.json`: `seed-spring_wheat` and `seed-spelt`.
   - `catalog/data/grain-handling.json`: wheat-class handling rows, plus a hulled-spelt row.
2. Mechanics stage: confirm `engine/phenology.ts` skips vernalization for these ids; add a dehulling step for spelt before milling, a milling product, a feed product, and a miller or feed-buyer channel in `engine/markets.ts`.
3. Calibration stage: yield, protein, price and milling yield bands against Iowa and Upper Midwest references.

Existing runs stay byte-identical: no opening field plants either crop, and winter wheat's vernalization branch is untouched.

## Equipment and facilities

Existing: grain drill, combine with small-grain header, grain truck, grain storage and a drier. Needed for a milling enterprise: a seed cleaner, a dehuller for spelt, a stone or hammer mill, packaging and a flour cooler. Straw handling reuses the baler.

## Markets and buyers

- Organic and regenerative grain buyers, millers and bakeries for identity-preserved wheat.
- Feed and livestock buyers for lower-grade wheat and spelt; seed and cover-crop buyers
  for a small portion.
- Direct sale of flour, berries and straw at farmers markets, CSAs and food hubs.

Grading covers test weight, protein, moisture, falling number and foreign matter; contracts are often identity-preserved with storage segregation, and flour is far more perishable than grain.

## Economics

Provisional only (`estimate`): yield, base price, seed cost, N rate, milling yield and flour price. Repo anchors are shape references, not quotes: `winter_wheat.json` carries 80 bu/ac yield ceiling and a 600 cents/bu base price, and `oats` carries 400 cents/bu, all `usda_nass`/low or `estimate`. A calibration pass must prove modelled yield and grain price within a reasonable band of the USDA NASS Iowa wheat series, that spring wheat is not automatically more profitable than winter wheat, and that milling adds a real cost as well as a premium.

## Data requests (external sources needed)

- USDA NASS Iowa wheat by class (spring versus winter) production and price; ISU Extension spring wheat and spelt variety trials and enterprise budgets.
- Organic and identity-preserved contract terms and price premiums.
- Spelt dehulling yield and miller specifications; feed value versus corn and oats.

Each missing number blocks a calibration claim.

## lat.md call-outs

Existing:

- `[[crops#Crop development]]`
- `[[crops#Planting timing and weather losses]]`
- `[[crops#Yield and harvest]]`
- `[[crops#Crop quality and rotation memory]]`
- `[[crops#Nutrients and fertilizer]]`
- `[[crop-operations#Quality grading]]`
- `[[crop-operations#Valuation and moisture]]`
- `[[marketing-channels#Direct channels]]`
- `[[events-markets#Markets and prices]]`
- `[[catalog#Catalog bundle]]`

When implemented, update the crop-development section to state that photoperiod
and vernalization gating stay winter-wheat-specific, and add spelt to the
hulled-grain notes. Do not add it to lat.md before implementation.

## Risks and open questions

- Spring wheat heat during grain fill can cut yield and test weight.
- Fusarium head blight is a real quality risk; DON limits can close markets.
- Spelt's hull changes seed mass, storage and milling economics, and a niche crop
  can be over-weighted relative to Iowa's corn-soybean base.

1. Are these two crop ids or one `hulled_wheat` id with variety data?
2. Is spelt sold as hulled feed grain, dehulled berry, or flour?
3. Does milling belong in value-added processing or a new mill enterprise?
4. Should spring wheat share winter wheat's rotation host group and interval?

## Acceptance ideas

- Adding both catalog rows leaves every existing opening and golden run byte-identical.
- Spring wheat planted in the fall window is rejected, and winter wheat is unaffected.
- Spring wheat does not accrue vernalization credit and matures in its first season.
- Spelt dehulling consumes hull mass and yields a berry lot, not a hidden free kernel.
- A DON-flagged lot is refused by a flour buyer but allowed as feed.
