# Carrots (crop)

Status: proposed, not implemented.
Priority: P3.
Group: new.
Related: [vegetable enterprise](./vegetable-enterprise.md), [vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Why Iowa

Fresh-market and storage carrots are a standard crop on Iowa diversified vegetable farms: CSA boxes, farmers markets, restaurants and winter storage shares. Central Iowa's sandy and loamy soils, raised beds and irrigated market gardens suit them, and the storage crop extends the selling season into winter. Carrots are also a garden crop; the register includes them because market farms grow them commercially at a real, if small, scale next to corn and soybeans.

What the benchmark cannot test today: a direct-seeded vegetable with a long succession calendar, a hand-lifted root sold by bunch or pound, washing and packing before sale, and cold storage that carries a perishable lot across months. Potato covers a root crop with storage shrink, but not succession seeding or fresh-market pack-out.

## Fit with the current system

- Shared vegetable lot, grade, cold-chain and buyer mechanics are owned by [vegetable-enterprise.md](./vegetable-enterprise.md); this document covers carrot-specific agronomy, windows, yields and markets.
- Reuses the annual crop stand and stress physics (`engine/agronomy.ts`, `engine/phenology.ts`, `engine/soil.ts`, `engine/yield.ts`) and planting windows in `engine/timing-curves.ts`.
- Reuses root-crop storage: `engine/crop-quality.ts#advanceStoredCropQuality` regrades root lots, `engine/storage-logistics.ts` sizes a store (`isRootWeightUnit`, `rootStoreBuildQuoteCents`), and the `root_crop` flag exists in `catalog/schemas.ts`.
- Reuses postharvest lines `wash_pack`, `hydro_cooler`, `forced_air_cooler` and `grader_sizer` (`engine/postharvest.ts#POSTHARVEST_LINES`) and direct channels `direct_csa`, `direct_local` and `food_hub` (`catalog/data/markets/markets.json`).
- Reuses canning and freezing: `carrot` is already in the produce input set of `engine/value-added-processing.ts` (`PROCESSING_LINES.canning`, `.freezing`, `PRODUCE_INPUT_IDS`).
- Genuinely new: a direct-seeded succession plan, carrot grade bands (bunch and size class), a cold-storage shelf life longer than the flower cooler's, and harvest units `lb`/`bunch`.
- Closest existing analogue: potato for storage and root handling, pumpkin for a warm-season direct-seeded row crop. It is not a relabel: carrot seed is tiny and shallow, germination needs surface moisture, the crop is succession-planted and hand-harvested, and the sale unit is a fresh bunch or washed pound rather than a bushel.

## Agronomy or husbandry requirements

- Ground and climate: deep, stone-free, well-drained sandy loam or muck; raised beds on heavy soil; pH around 6.0-6.8 (`estimate`); cool-season, frost-tolerant at emergence but not at hard freeze.
- Calendar: spring successions from April through early July, then fall and storage plantings in July that size in cool weather. Harvest runs June to November, and storage lots are held into winter. Iowa summer heat costs root quality, so the storage crop is the reliable one.
- Nutrients and water: moderate N, adequate P/K, no fresh manure close to planting (forking and weeds); steady irrigation for germination and to prevent splitting after dry spells.
- Rotation, pests and disease: rotate at least three years away from carrot and other umbellifers; carrot rust fly, leaf blight and aster yellows; weeds dominate at the seedling stage.
- Harvest form: hand or undercutter lift, topped or bunched, washed and graded; storage roots are topped, cooled and held near freezing at high humidity. Nantes/imperator types for bunches, storage types for winter shares.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage: add `carrot` to `CROP_IDS` in `catalog/schemas.ts` and `catalog/data/crops/carrot.json` with GDD, planting window, seed rate, harvest window, `yield_ceiling`, `base_price` in cents/lb, a null `pollination_effect`, the `root_crop` flag and provenance tags. Add a seed population band in `catalog/seed-populations.ts`, a handling row in `catalog/data/grain-handling.json`, a seed product row, and `carrot` to the `direct_csa`, `direct_local` and `food_hub` crop lists in `catalog/data/markets/markets.json`. No engine change.
2. Mechanics stage: succession plantings (shared with the umbrella), repeated hand harvest into `lb`/`bunch` lots, carrot grade bands, a longer cold-storage life on the cooler seam, and wash/pack through `engine/postharvest.ts#processHarvestLot`. Reuse `advanceStoredCropQuality` rather than a second storage model.
3. Calibration stage: reference bands for yield, price, hand hours, pack-out loss and storage shrink; golden scenarios for a spring succession, a storage crop and a missed-cooling failure.

Existing runs stay byte-identical when the feature is absent: no opening field plants carrot and no contract references it. Adding the id changes the catalog hash once, a recorded data-version change.

## Equipment and facilities

- Bed shaper, precision seeder, drip tape, cultivation and weeding tools, carrot undercutter or lifter, wash line, bunching tables and cold room.
- Existing lines that fit: `wash_pack`, `hydro_cooler`, `forced_air_cooler`, `grader_sizer`; a root storage structure through `engine/storage-logistics.ts`.
- Planned catalog rows, capacities and costs: [vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Markets and buyers

- Direct: CSA shares, farmers markets, restaurants, food hub and winter storage shares.
- Wholesale: grocery and co-op produce buyers, distributors; processing: canning and freezing lines.
- Grading and perishability: bunch grade and root size drive direct price; washed roots need cooling, and storage lots shrink through the winter. Carrots keep longer than greens but are not shelf-stable.

## Economics

Provisional only (`estimate`): fresh bunch and storage yields, price per bunch and per pound, seed and wash-line cost, hand-harvest hours per acre, pack-out loss and monthly storage shrink. No number is calibrated. A calibration pass must place modeled gross margin inside an ISU Extension vegetable enterprise budget band and show that hand labor is paid before profit.

## Data requests (external sources needed)

- ISU Extension carrot or vegetable enterprise budget (yields, costs, labor hours).
- USDA NASS Iowa vegetable acreage, production and price series where Iowa is reported.
- USDA AMS terminal-market and farmers-market price reports for the Iowa region.
- Pack-out loss and cold-storage shrink rates for carrots.
- Seed cost and seed-rate references, and processor terms if carrots move through canning or freezing.

Each missing number blocks a calibration claim: without them this stays a proposal with `estimate` anchors only.

## lat.md call-outs

Existing: `[[crops#Crop development]]`, `[[crops#Yield and harvest]]`, `[[crops#Planting timing and weather losses]]`, `[[crops#Crop quality and rotation memory]]`, `[[crop-operations#Quality grading]]`, `[[crop-operations#Specialty post-harvest and protected cultivation]]`, `[[marketing-channels#Direct channels]]`, `[[machinery-labor#Labor]]`, `[[catalog#Catalog bundle]]`.

When implemented, add a "Vegetable enterprise" section to `lat.md/crops.md` and a carrot note under storage. Do not add proposal sections to lat.md before implementation.

## Risks and open questions

- The sector is small; over-weighting vegetables in a Central-Iowa benchmark would be invalid.
- Succession and hand harvest can dominate the agent's action budget.
- Storage shrink and pack-out losses must be legible, never hidden in a price.

1. Is one `carrot` id with varieties enough, or do fresh and storage types need separate profiles?
2. Should storage be a root-store structure or a generic cooler with a longer shelf life?
3. How much hand-labor resolution does succession planting need?
4. Is bunching a harvest form or a pack step?

## Acceptance ideas

- A spring succession yields several small harvests instead of one glut, each lot with its own grade and shelf life, and a storage lot shrinks through the existing root-storage writer into winter.
- Missed cooling shortens shelf life and posts shrink rather than free yield.
- Every existing commodity, flower and livestock golden run is byte-identical with no carrot profile active.
