# Parsnips (crop)

Status: proposed, not implemented.
Priority: P3.
Group: new.
Related: [vegetable enterprise](./vegetable-enterprise.md), [carrots](./carrots.md), [vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Why Iowa

Parsnips are a storage and winter-share crop on Iowa diversified vegetable farms: CSA boxes, farmers markets and restaurants around Central Iowa, and a crop that can be left in the field into early winter. They suit the state's long cool fall, they sweeten after frost, and they hold in cold storage through the winter selling season. Parsnips are also a garden crop; the register includes them because market farms grow them commercially at a small scale and because they exercise a long-season root with slow, unreliable germination.

What the benchmark cannot test today: a direct-seeded crop with a 100-plus day season, a germination gate that depends on fresh seed and surface moisture, a quality change caused by frost (starch to sugar), and a storage lot that carries a winter share. Carrot covers a root crop and storage, but not frost sweetening or a season this long.

## Fit with the current system

- Shared vegetable lot, grade, cold-chain and buyer mechanics are owned by [vegetable-enterprise.md](./vegetable-enterprise.md); this document covers parsnip-specific agronomy, windows, yields and markets.
- Reuses the annual crop stand and stress physics (`engine/agronomy.ts#createAgronomySystem`, `engine/phenology.ts#createCropStand`, `engine/soil.ts#createSoil`, `engine/yield.ts#yieldPotential`) and planting windows in `engine/timing-curves.ts#PLANTING_SLOPES`.
- Reuses root handling: the `root_crop` flag in `catalog/schemas.ts`, storage shrink through `engine/crop-quality.ts#advanceStoredCropQuality`, and root-store sizing through `engine/storage-logistics.ts#isRootWeightUnit` and `#rootStoreBuildQuoteCents`.
- Reuses postharvest lines `wash_pack`, `hydro_cooler` and `grader_sizer` (`engine/postharvest.ts#POSTHARVEST_LINES`, `#processHarvestLot`) and direct channels `direct_csa`, `direct_local` and `food_hub` (`catalog/data/markets/markets.json`, `engine/direct-channels.ts#directSalePriceCents`).
- Reuses the frost machinery already used for hardiness and harvest gating (`engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `engine/water-operations.ts#frostHarvestGateForField`) as the seam for a frost-sweetening event.
- Genuinely new: a fresh-seed germination factor, a frost-sweetening quality state, a very long harvest window that spans fall into winter, and a storage life that carries a winter share.
- Closest existing analogue: carrot for a hand-lifted, washed root and cold storage, and potato for a stored root with quality aging. It is not a relabel: parsnip seed dies quickly, germination is slow and uneven, the crop occupies the ground for most of the season, and frost changes the product's quality for the better.

## Agronomy or husbandry requirements

- Ground and climate: deep, stone-free, well-drained loam, pH about 6.0-6.8 (`estimate`), raised beds on heavy soil; cold-hardy and frost-tolerant, with long roots that fork in shallow or stony ground.
- Calendar: direct seed as early as the ground can be worked (March-April) because the season is long; harvest from October after frost through November, or overwinter in the field under mulch and lift in early spring. Storage lots are held into winter.
- GDD and varieties: base 5 °C with roughly 1,400-1,800 GDD to marketable size (`estimate`). Hollow-crown and other long white types; a shorter, broader type for heavy soil.
- Spacing and population: rows 18-24 in apart, thinned to 3-6 in in-row (`estimate`); populations feed `catalog/seed-populations.ts#seedPopulationBandFor`.
- Nutrients and water: moderate N, adequate P/K, no fresh manure; steady moisture for germination, then deep watering through the season.
- Rotation, pests and disease: rotate at least three years away from parsnip and other umbellifers; parsnip webworm, carrot fly, Cercospora blight and root canker. Weeds dominate the slow seedling stage.
- Harvest form: undercutter or hand lift, topped, washed and graded; roots held near freezing at high humidity. Frost converts starch to sugar, so a frosted lot grades sweeter than an unfrosted one.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage: add `parsnip` to `CROP_IDS` in `catalog/schemas.ts` and `catalog/data/crops/parsnip.json` with GDD base 5 °C, a long planting and harvest window, `yield_ceiling` in lb/ac, `base_price` in cents/lb, a null `pollination_effect`, the `root_crop` flag and per-field provenance tags. Add a seed population band in `catalog/seed-populations.ts`, a handling row in `catalog/data/grain-handling.json`, a seed product row, and `parsnip` to `direct_local`, `direct_csa` and `food_hub` in `catalog/data/markets/markets.json`. No engine change.
2. Mechanics stage: a seed-lot vigour factor on germination, thinning, a frost-sweetening quality event that raises grade after a hard frost, a long harvest window, storage shrink through `engine/crop-quality.ts#advanceStoredCropQuality`, and wash/pack through `engine/postharvest.ts#processHarvestLot`.
3. Calibration stage: reference bands for yield, price, hand hours, germination and storage shrink; golden scenarios for an early planting, a frosted harvest, a winter storage lot and a poor-germination replant decision.

Existing runs stay byte-identical when the feature is absent: no opening field plants parsnip and no contract references it. Adding the id changes the catalog hash once, a recorded data-version change.

## Equipment and facilities

- Precision seeder, drip tape, cultivation and weeding tools, undercutter or lifter, wash line and cold room.
- Existing lines that fit: `wash_pack`, `hydro_cooler`, `grader_sizer`; a root store through `engine/storage-logistics.ts`.
- Planned catalog rows, capacities and costs: [vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Markets and buyers

- Direct: CSA shares, farmers markets, restaurants, food hub and winter storage shares.
- Wholesale: grocery and co-op produce buyers and distributors; freezing and canning only if a processing line accepts the id.
- Grading and perishability: root size and shape drive direct price; frost-sweetened roots are the premium product. Parsnips keep well in cold storage but lose quality if they dry out or freeze hard.

## Economics

Provisional only (`estimate`): per-acre yield, price per pound, seed cost, hand hours, germination loss and storage shrink. No number is calibrated. A calibration pass must place modelled gross margin inside an ISU Extension vegetable enterprise budget band and show that hand harvest is paid before profit.

## Data requests (external sources needed)

- ISU Extension parsnip or vegetable enterprise budget (yields, costs, labour hours).
- USDA NASS Iowa vegetable acreage and price series where parsnips are reported.
- USDA AMS terminal-market and farmers-market price reports for the Iowa region.
- Seed vigour, germination rates and storage life of parsnip seed.
- Frost-sweetening measurements and their effect on grade.
- Storage shrink and pack-out loss for parsnips.

Each missing number blocks a calibration claim: without them this stays a proposal with `estimate` anchors only.

## lat.md call-outs

Existing: `[[crops#Crop development]]`, `[[crops#Yield and harvest]]`, `[[crops#Planting timing and weather losses]]`, `[[crops#Crop quality and rotation memory]]`, `[[crop-operations#Quality grading]]`, `[[crop-operations#Hauling and storage]]`, `[[crop-operations#Specialty post-harvest and protected cultivation]]`, `[[marketing-channels#Direct channels]]`, `[[machinery-labor#Labor]]`, `[[catalog#Catalog bundle]]`.

When implemented, add a "Vegetable enterprise" section to `lat.md/crops.md` and a parsnip note under storage. Do not add proposal sections to lat.md before implementation.

## Risks and open questions

- A slow, uneven stand can waste a whole season; the model must let the agent see and react.
- Frost sweetening must be legible, not a hidden price bump.
- The sector is small; over-weighting vegetables in a Central-Iowa benchmark would be invalid.

1. Is frost sweetening a lot state, a field stage or a grade overlay?
2. Is seed vigour a seed-lot property or a planting-date factor?
3. Should overwintering in the field be supported in the first slice?
4. Is one `parsnip` id enough, or do short and long types need separate profiles?

## Acceptance ideas

- A frosted harvest grades higher than the same stand lifted before frost.
- A low-vigour seed lot thins the stand and lowers yield rather than failing silently.
- A storage lot shrinks through `advanceStoredCropQuality` into winter.
- Every existing commodity, flower and livestock golden run is byte-identical with no parsnip profile active.
