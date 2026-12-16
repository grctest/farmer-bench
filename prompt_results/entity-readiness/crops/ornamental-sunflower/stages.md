# sunflower_flowers - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity distinct from oilseed sunflower
All gates pass. `CROP_IDS` includes both ids; `FLOWER_CROP_IDS` contains only the
two flower ids; `src/farmbench/engine/flower-contract.ts#isFlowerCropId` rejects
the oilseed. The flower row is bunch-denominated while the oilseed row is lb.

| Claim | Source symbol | Class |
|---|---|---|
| Separate catalog rows/units | `sunflower.json` vs `sunflower_flowers.json` | source-verified |
| No bushel alias for stem lots | `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock` | source-verified |

Finding OS-01 (Low): provenance estimate/low.

## Stage 2 - Site and soil
All gates pass. Soil/pH/trafficability; shared Sclerotinia pressure at
`src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS`.

## Stage 3 - Nutrition (stem basis)
All gates pass. Nutrient removal at the cut uses `flowerBunchesToPounds`, not the
oilseed 2,200 lb/ac basis (`src/farmbench/engine/flower-contract.ts#flowerBunchesToPounds`).

## Stage 4 - Weather, pollination and the bloom gate
All gates pass. `src/farmbench/engine/bees.ts` maps `sunflower_flowers` to the
boosted sensitivity; `canonicalPollinationFactor` reaches cut value; the cut gate
requires `flowering` (`src/farmbench/engine/flower-contract.ts#flowerHarvestReady`).

## Stage 5 - Management practices
Gates: E/R/X/F/O/S pass; P partial. Finding OS-02 (Medium): the 0.86 stand fraction
is not applied to yield (`src/farmbench/engine/crop-completion.ts`, canola-only).

## Stage 6 - Planting calendar
Gates: E/R/X/F/O pass; S partial. Finding OS-03 (Low): no rotation-interval row
for `sunflower_flowers` in `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS`.

## Stage 7 - Growth and monitoring
All gates pass. `src/farmbench/engine/phenology.ts#advanceCropStandTick`,
`#stageForStandGdd`. Finding OS-04 (Low): `predictedFloweringDay` is not
recomputed after a cut, so the next-bloom estimate can go stale.

## Stage 8 - Cut timing
Gates: E/R/X/F/O/S pass; P partial. Finding OS-05 (Medium): rain and wind damage
to open blooms is not priced in the flower grade path.

## Stage 9 - Cut execution, units and quality
All gates pass. `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`;
integer bunch counts; grade from `src/farmbench/engine/flower-quality.ts#evaluateFlowerQuality`.

## Stage 10 - Sale economics
Gates: E/R/X/F/O/S pass; P partial. `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`,
`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; florist demand cap
120-480 bunches (`src/farmbench/engine/flower-enterprise.ts`). Finding OS-06 (High
economic): demand is far below one acre's 5,400-bunch capacity.

## Stage 11 - Cold chain
Gates: E/R/X/F/O pass; S partial. `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality`;
cooler capacity gates at `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate`.
Finding OS-07 (Medium): the cut lot is not linked to its cooler
(`storageStructureId` unstamped) in this audit's read.

## Stage 12 - Unsellable output
All gates pass. `src/farmbench/engine/flower-enterprise.ts#disposeFlowerLot`,
`#flowerLotMassPathRefusal`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## Stage 13 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed run executed; economics not
established.
