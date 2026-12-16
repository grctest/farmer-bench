# cut_flowers - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity, catalog and discovery
All gates pass. `CROP_IDS` and `FLOWER_CROP_IDS` include `cut_flowers`;
`src/farmbench/engine/flower-contract.ts#isFlowerCropId` accepts it and rejects
the oilseed `sunflower`; row carries 4 cuts, flowering maturity, 12,000 bunch/ac.

| Claim | Source symbol | Class |
|---|---|---|
| Bunch is the sale unit | `src/farmbench/engine/flower-contract.ts#FLOWER_SALE_UNIT` | source-verified |
| Cultivar seed/plug population exists | `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop` | source-verified |

Finding CF-01 (Low): provenance estimate/low for flower magnitudes.

## Stage 2 - Site and soil
All gates pass. Soil/pH/trafficability at `soil-grading.ts`, `soil.ts`;
`rotationPathogenPressure` applies to flower host groups
(`src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS`).

## Stage 3 - Nutrition across four cuts
All gates pass. Per-cut nutrient removal at
`src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest` through the
repeat-cut harvest path; bunch-to-pound conversion for mass-based paths at
`src/farmbench/engine/flower-contract.ts#flowerBunchesToPounds`.

## Stage 4 - Weather, Celsius GDD and the flowering gate
All gates pass. `src/farmbench/engine/phenology.ts#gddForDay`, `#stageForGdd`;
`src/farmbench/engine/flower-contract.ts#flowerHarvestReady` requires the
`flowering` stage, an open cut window and remaining cuts.

## Stage 5 - Management practices
Gates: E/R/X/F/O/S pass; P partial.

| Claim | Source symbol | Class |
|---|---|---|
| Hand-cut labour binds crew, hours and cash | `src/farmbench/engine/scheduler/capacity.ts#HAND_HARVEST_LABOUR` (cut_flowers) | source-verified |
| 0.82 final stand does not reach yield | `src/farmbench/engine/crop-completion.ts` (canola-only) | source-verified |

Finding CF-02 (Medium): the catalog stand fraction is not applied to flower yield.

## Stage 6 - Planting calendar
Gates: E/R/X/F/O pass; S partial; P pass.

| Claim | Source symbol | Class |
|---|---|---|
| No final-planting day row | `src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_DAYS` (no `cut_flowers`) | source-verified |
| No rotation-interval row | `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS` (no `cut_flowers`) | source-verified |

Finding CF-03 (Low): the flower crop has no final-planting day or rotation-interval
row; it takes the priced-slope fallback and a default rotation interval.

## Stage 7 - Growth and four-cut stand
All gates pass. `src/farmbench/engine/phenology.ts#advanceCropStandTick`;
`src/farmbench/engine/flower-contract.ts#createFlowerCuttingState`; the stand resets
to `planted` after a non-final cut (`src/farmbench/engine/crop-completion.ts`).

## Stage 8 - Cut timing
Gates: E/R/X/F/O/S pass; P partial. `flowerHarvestReady` gates the cut at
completion. Finding CF-04 (Medium): rain damage at cut is hardwired to 0 (no rain
term in `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade`), so cutting
into rain carries no penalty.

## Stage 9 - Cut execution, bunch units and grading
All gates pass. `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`;
one integer bunch lot per cut (zoned ids carry `-cutN`), florist grade persisted by
`src/farmbench/engine/flower-quality.ts#evaluateFlowerQuality`.

## Stage 10 - Sale economics by florist grade
Gates: E/R/X/F/O/S pass; P partial.

| Claim | Source symbol | Class |
|---|---|---|
| Grade haircuts | `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` | source-verified |
| Settled-truth pricing | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | source-verified |
| Florist daily demand cap | `src/farmbench/engine/flower-enterprise.ts#FLORIST_DEMAND_MIN_BUNCHES` | source-verified |

Finding CF-05 (High economic): one acre at the 12,000 bunch/ac ceiling produces
far more than the 120-480 bunch daily demand, so most production cannot reach the
florist channel without further outlets. Fix: add wholesale/cull/oil-buyer outlets
or scale demand.

## Stage 11 - Cold chain
All gates pass. `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate`,
`#flowerCoolerCapacityGate`; `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality`
decays by persisted holding temperature and RH; `src/farmbench/tools/registry/storage.ts#holdFlowers`.
Finding CF-06 (Low): the cut gate is serviceability-based rather than
cooler-capacity-based at booking (per prompt lead); verify at the work order.

## Stage 12 - Unsellable output
All gates pass. `src/farmbench/engine/flower-enterprise.ts#disposeFlowerLot`
(per-bunch disposal), `#FLOWER_BUNCH_ONLY_CODE`, `#flowerLotMassPathRefusal`;
`src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## Stage 13 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed flower run executed; the
bunch/ac x price reference is a paper gross.
