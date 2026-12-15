# Beets (crop)

Status: proposed, not implemented.
Priority: P3.
Group: new.
Related: [vegetable enterprise](./vegetable-enterprise.md), [vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Why Iowa

Table beets are a staple of Iowa diversified vegetable farms: CSA boxes, farmers markets, restaurant sales and winter storage shares around Central Iowa. Bunching beets fit the cool spring window, storage beets size through the fall, and canning or pickling buyers take surplus roots. Beets are also a garden crop; the register includes them because market farms grow them commercially at a real, if small, scale next to corn and soybeans, and because they share the root-storage and root-grading logic already used for potato and sugar beet.

What the benchmark cannot test today: a direct-seeded root vegetable that must be thinned, a harvest sold two ways (bunched with tops or topped for storage), and one lot that moves from fresh bunch to winter store to a processor. `sugar_beet` exists as an industrial crop, but table beet is a different crop, unit and sale path.

## Fit with the current system

- Shared vegetable lot, grade, cold-chain and buyer mechanics are owned by [vegetable-enterprise.md](./vegetable-enterprise.md); this document covers beet-specific agronomy, windows, yields and markets.
- Reuses the annual crop stand and stress physics (`engine/agronomy.ts#createAgronomySystem`, `engine/phenology.ts#createCropStand`, `engine/soil.ts#createSoil`, `engine/yield.ts#yieldPotential`) and planting windows in `engine/timing-curves.ts#PLANTING_SLOPES`.
- Reuses root handling: the `root_crop` flag in `catalog/schemas.ts`, storage shrink through `engine/crop-quality.ts#advanceStoredCropQuality`, and root-store sizing through `engine/storage-logistics.ts#isRootWeightUnit` and `#rootStoreBuildQuoteCents`.
- Reuses postharvest lines `wash_pack`, `hydro_cooler` and `grader_sizer` (`engine/postharvest.ts#POSTHARVEST_LINES`, `#processHarvestLot`) and direct channels `direct_csa`, `direct_local` and `food_hub` (`catalog/data/markets/markets.json`, `engine/direct-channels.ts#directSalePriceCents`).
- Reuses canning and pickling only after a data change: `sugar_beet` is in `engine/value-added-processing.ts#PRODUCE_INPUT_IDS`, but a table `beet` id is not, so the line needs a `beet` row.
- Genuinely new: multigerm seed and a thinning operation, bunch versus topped harvest forms, beet grade bands (bunch diameter, root size) and a storage life longer than the flower cooler's.
- Closest existing analogue: carrot for a hand-lifted, washed root sold by bunch or pound, and `sugar_beet` for the root-store and processing seam. It is not a relabel: beet seed is a multigerm cluster, the crop is direct-seeded and thinned, and the sale unit is a fresh bunch or a graded root rather than a sugar-beet tonne.

## Agronomy or husbandry requirements

- Ground and climate: well-drained loam, pH about 6.0-7.0 (`estimate`), raised beds on heavy soil; cool-season and frost-tolerant, but a warm spell followed by cold can bolt the crop.
- Calendar: direct seed from April through June and again in late July for fall storage; harvest June to November, with storage roots held into winter. Iowa summer heat slows red beets, so the fall crop is the reliable one.
- GDD and varieties: base 5 °C with roughly 1,000-1,200 GDD to storage size (`estimate`). Detroit-type red for bunching and storage, Chioggia and golden types for market colour, Cylindra for slicing.
- Spacing and population: rows 12-18 in apart, thinned to 2-4 in in-row (`estimate`); each seed cluster produces several seedlings, so thinning is a real pass. Populations feed `catalog/seed-populations.ts#seedPopulationBandFor`.
- Nutrients and water: moderate N, adequate P/K, boron-sensitive; steady moisture for even roots, no fresh manure.
- Rotation, pests and disease: rotate at least three years away from beet, chard and spinach (chenopod host group); flea beetle, leafminer, aphids, damping-off and Cercospora leaf spot.
- Harvest form: hand or undercutter lift; bunch beets topped to a uniform bunch and cooled, storage beets topped, graded and held near freezing at high humidity.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage: add `beet` to `CROP_IDS` in `catalog/schemas.ts` and `catalog/data/crops/beet.json` with GDD base 5 °C, planting and harvest windows, `yield_ceiling` in lb/ac, `base_price` in cents/lb, a null `pollination_effect`, the `root_crop` and `row_crop` flags and per-field provenance tags. Add a seed population band in `catalog/seed-populations.ts`, a handling row in `catalog/data/grain-handling.json`, a seed product row, and `beet` to `direct_local`, `direct_csa` and `food_hub` in `catalog/data/markets/markets.json`. No engine change.
2. Mechanics stage: a thinning work order for multigerm stands; bunch and topped harvest variants with their own units and grade bands; cold-storage shelf life on the cooler seam; wash/pack through `engine/postharvest.ts#processHarvestLot`; storage shrink through `engine/crop-quality.ts#advanceStoredCropQuality`. Add `beet` to `PRODUCE_INPUT_IDS` only if a canning or pickling line is in scope.
3. Calibration stage: reference bands for bunch and storage yield, price by channel, hand hours, pack-out loss and storage shrink; golden scenarios for a spring bunching succession, a fall storage crop and a canning batch.

Existing runs stay byte-identical when the feature is absent: no opening field plants beet and no contract references it. Adding the id changes the catalog hash once, a recorded data-version change.

## Equipment and facilities

- Bed shaper, precision seeder, thinning hoes and hand crews, undercutter or lifter, wash line, bunching table and cold room.
- Existing lines that fit: `wash_pack`, `hydro_cooler`, `grader_sizer`; a root store through `engine/storage-logistics.ts`.
- Planned catalog rows, capacities and costs: [vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Markets and buyers

- Direct: CSA shares, farmers markets, restaurants, food hub and winter storage shares.
- Wholesale: grocery and co-op produce buyers and distributors; processing: canning and pickling lines.
- Grading and perishability: bunch diameter and root size drive direct price; bunched tops wilt fast and must be cooled, while storage roots shrink through the winter. Beets keep longer than greens but are not shelf-stable.

## Economics

Provisional only (`estimate`): bunch and storage yields per acre, price per bunch and per pound, seed and wash-line cost, hand-harvest and thinning hours, pack-out loss and monthly storage shrink. No number is calibrated. A calibration pass must place modelled gross margin inside an ISU Extension vegetable enterprise budget band and show that thinning and hand harvest are paid before profit.

## Data requests (external sources needed)

- ISU Extension beet or vegetable enterprise budget (yields, costs, labour hours).
- USDA NASS Iowa vegetable acreage, production and price series where beets are reported.
- USDA AMS terminal-market and farmers-market price reports for the Iowa region.
- Multigerm seeding rate, thinning labour and final stand targets.
- Pack-out loss and cold-storage shrink rates for table beets.
- Processor contract terms for canning or pickling beets.

Each missing number blocks a calibration claim: without them this stays a proposal with `estimate` anchors only.

## lat.md call-outs

Existing: `[[crops#Crop development]]`, `[[crops#Yield and harvest]]`, `[[crops#Planting timing and weather losses]]`, `[[crops#Crop quality and rotation memory]]`, `[[crop-operations#Quality grading]]`, `[[crop-operations#Hauling and storage]]`, `[[crop-operations#Specialty post-harvest and protected cultivation]]`, `[[crop-operations#Value-added processing]]`, `[[marketing-channels#Direct channels]]`, `[[machinery-labor#Labor]]`, `[[catalog#Catalog bundle]]`.

When implemented, add a "Vegetable enterprise" section to `lat.md/crops.md` and a beet note under root storage. Do not add proposal sections to lat.md before implementation.

## Risks and open questions

- The sector is small; over-weighting vegetables in a Central-Iowa benchmark would be invalid.
- Multigerm stands and thinning labour can dominate the agent's action budget.
- Storage shrink and pack-out losses must be legible, never hidden in a price.

1. Is one `beet` id with variety traits enough, or do bunching and storage types need separate profiles?
2. Is thinning its own work order or a planting-rate decision?
3. Is bunching a harvest form or a pack step?
4. Should table beet share the sugar-beet processing path or stay a separate produce input?

## Acceptance ideas

- A spring bunching succession yields several small harvests instead of one glut, each lot with its own grade and shelf life.
- A fall storage lot shrinks and regrades through `advanceStoredCropQuality` into winter.
- Missed cooling wilts tops and posts shrink, never free yield.
- Every existing commodity, flower and livestock golden run is byte-identical with no beet profile active.
