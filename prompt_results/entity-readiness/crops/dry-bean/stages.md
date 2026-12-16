# dry_bean - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity, catalog and discovery
All gates pass. `CROP_IDS` includes `dry_bean`; 105,000 seeds/ac and
`storage_sensitive` load from `dry_bean.json`; 60 lb/bu from
`src/farmbench/core/units.ts#BUSHEL_WEIGHT_POUNDS`. Finding DB-01 (Low):
provenance estimate/low.

## Stage 2 - Site and soil
All gates pass. Soil/pH/trafficability; rotation interval 3
(`src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS`); Sclerotinia host
group shared with sunflower (`#ROTATION_PATHOGEN_HOST_GROUPS`).

## Stage 3 - Nutrition
All gates pass. 40 lb/ac reference; uptake/export at
`src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`,
`#settleCropNutrientsAtHarvest`.

## Stage 4 - Weather and climate
All gates pass. `src/farmbench/engine/yield.ts#WATER_STRESS_KY` dry_bean entry
(0.9 overall, 1.15 pod set); crusting/heat/kill at
`src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction`,
`#floweringHeatYieldFactor`, `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`.

## Stage 5 - Management practices
Gates: E/R/X/F/O/S pass; P partial. Finding DB-02 (Medium): the 0.875 stand is not
applied to yield (`src/farmbench/engine/crop-completion.ts`, canola-only).

## Stage 6 - Planting calendar
All gates pass. `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES`;
10 C gate; non-RMA day 170 (`#NON_RMA_FINAL_PLANTING_DAYS`).

## Stage 7 - Growth and monitoring
All gates pass. `src/farmbench/engine/phenology.ts#advanceCropStandTick`,
`#stageForStandGdd`, `#dailyQualityProduct`.

## Stage 8 - Harvest timing
All gates pass. `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct`,
`#moistureCoupledHarvestLossPct`; the 22% severe moisture gate lives in
`src/farmbench/engine/crop-quality.ts`.

## Stage 9 - Harvest execution and grading
All gates pass. `src/farmbench/engine/harvest.ts#harvestToInventory`,
`#combineLossFromSettings`; split/foreign-matter dockage at
`#harvestGrade`.

## Stage 10 - Sale economics
All gates pass. `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`,
`#GRADE_DISCOUNTS`, `src/farmbench/engine/elevator.ts#buildSettlementTicket`.

## Stage 11 - Storage
All gates pass.

| Claim | Source symbol | Class |
|---|---|---|
| 35 C drying-air ceiling | `src/farmbench/engine/drying.ts#DRY_BEAN_MAX_DRYING_AIR_TEMP_C` | source-verified |
| Heat-damage share above the ceiling | `src/farmbench/engine/drying.ts#cropHeatDamageShare` | source-verified |
| Heating and mixing risk | `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk`, `#binMixingSpoilageShare` | source-verified |
| Stored-quality aging | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` | source-verified |

## Stage 12 - Unsellable output
All gates pass. `src/farmbench/engine/market-sale-paths.ts#refusedSaleDisposal`,
`src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR`,
`src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## Stage 13 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed dry-bean run executed;
economics not established. The 2,000 lb x 35c reference is a paper gross.
