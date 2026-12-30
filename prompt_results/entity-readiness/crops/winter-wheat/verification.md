# Verification

Static re-derivation on 2026-12-29 against the current `src/` and `lat.md/` tree.
No fixed-seed dispatcher probe was executed. Every assertion in the report is
**source-verified**; there are no `runtime-probed`, `committed-artifact` or
`historical` claims used as current proof.

## Horizon arithmetic (WW-01)

Derived from `src/farmbench/catalog/data/crops/winter_wheat.json`,
`src/farmbench/catalog/crops.ts#cropCalendarWindow`,
`src/farmbench/tools/harvest-gates.ts#harvestWindowBlock` and
`src/farmbench/engine/clock.ts#clockAtTick`.

| Quantity | Value |
|---|---|
| Catalog harvest window | Jul 5 – Jul 20 |
| `harvest.year_offset` | 1 |
| Raw day-of-year | start 186, end 201 |
| `cropCalendarWindow(..., 1)` | `{ startDay: 186, endDay: 566 }` |
| Absolute harvest window (`harvestWindowBlock`) | 551 – 566 |
| 365-day run terminal absolute day | 365 |
| `requiredHarvestHorizonDays('winter_wheat')` | 730 |
| `season --days` accepted range | 1..3650 |

A 365-day run therefore cannot satisfy the harvest window; a 730-day run reaches
absolute day 551 at year 1 day 186.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Caller path (verified) |
|---|---|---|---|---|
| `src/farmbench/catalog/crops.ts#loadCropCatalog` | yes | yes | yes | catalog loader / scenario |
| `src/farmbench/catalog/crops.ts#cropCalendarWindow` | yes | yes | yes | harvest gates, observation, planting guide |
| `src/farmbench/catalog/schemas.ts#CROP_IDS` | yes | yes | yes | `validate` / registry |
| `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop` | yes | yes | yes | planting validation |
| `src/farmbench/engine/varieties.ts#VARIETIES` / `#varietiesForCrop` | yes | yes | yes | crop guide + planting |
| `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES` | yes | yes | yes | `plantingDateYieldFactor` |
| `src/farmbench/engine/timing-curves.ts#plantingDateYieldFactor` | yes | yes | yes | planting completion |
| `src/farmbench/engine/timing-curves.ts#calibratedPlantingYieldFactor` | yes | yes | yes | planting completion |
| `src/farmbench/engine/timing-curves.ts#soilTemperatureGate` | yes | yes | yes | planting completion |
| `src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_DAYS` | yes | yes | yes | `finalPlantingCoverage` |
| `src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_VOID_FACTOR` | yes | yes | yes | planting completion |
| `src/farmbench/engine/timing-curves.ts#finalPlantingCoverage` | yes | yes | yes | planting completion |
| `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor` | yes | yes | yes | agronomy/environment |
| `src/farmbench/engine/timing-curves.ts#shatterLossFactor` | yes | yes | yes | harvest alerts/settlement |
| `src/farmbench/engine/timing-curves.ts#lodgingLossFactor` | yes | yes | yes | advisory only (WW-04) |
| `src/farmbench/engine/timing-curves.ts#MULCH_BONUS_CROPS` | yes | yes | yes | harvest settlement |
| `src/farmbench/engine/yield.ts#WATER_STRESS_KY` | yes | yes | yes | `etDeficitYieldFactor` |
| `src/farmbench/engine/yield.ts#waterStressFactor` | yes | yes | yes | advisory only (WW-04) |
| `src/farmbench/engine/yield.ts#nitrogenStressFactor` | yes | yes | yes | quality/yield path |
| `src/farmbench/engine/yield.ts#lodgingStressFactor` | yes | yes | yes | harvest settlement |
| `src/farmbench/engine/phenology.ts#createCropStand` | yes | yes | yes | plant completion |
| `src/farmbench/engine/phenology.ts#stageForGdd` | yes | yes | yes | `stageForStandGdd` |
| `src/farmbench/engine/phenology.ts#stageForStandGdd` | yes | yes | yes | `advanceCropStandTick` |
| `src/farmbench/engine/phenology.ts#effectiveGddForDay` | yes | yes | yes | agronomy GDD |
| `src/farmbench/engine/phenology.ts#vernalizationProgress` | yes | yes | yes | observation + effectiveGdd |
| `src/farmbench/engine/phenology.ts#vernalizationSatisfied` | yes | yes | yes | `stageForStandGdd` |
| `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS` | yes | yes | yes | `stageForStandGdd`, agronomy |
| `src/farmbench/engine/phenology.ts#photoperiodFactor` | yes | yes | yes | `effectiveGddForDay` |
| `src/farmbench/engine/phenology.ts#dailyQualityProduct` | yes | yes | yes | quality accumulation |
| `src/farmbench/engine/agronomy.ts#chillingHoursSincePlanting` | yes | yes | yes | vernalization fallback |
| `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics` | yes | yes | yes | observation/tools |
| `src/farmbench/engine/agronomy.ts#etWaterQualityCounterfactual` | yes | yes | yes | observability |
| `src/farmbench/engine/weather.ts#weatherYearFor` | yes | yes | yes | **no caller (WW-05)** |
| `src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake` | yes | yes | yes | crop nutrient uptake |
| `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` | yes | yes | yes | agronomy tick |
| `src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest` | yes | yes | yes | harvest completion |
| `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure` | yes | yes | yes | rotation/harvest quality |
| `src/farmbench/engine/crop-quality.ts#fusariumTimingAdjustment` | yes | yes | yes | harvest DON risk |
| `src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying` | yes | yes | yes | drying regrade |
| `src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays` | yes | yes | yes | Night grade aging |
| `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` | yes | yes | yes | Night storage pass |
| `src/farmbench/engine/harvest.ts#harvestToInventory` | yes | yes | yes | harvest completion |
| `src/farmbench/engine/harvest.ts#combineLossFromSettings` | yes | yes | yes | harvest completion |
| `src/farmbench/engine/harvest.ts#sproutDamagePctForHarvest` | yes | yes | yes | harvest completion |
| `src/farmbench/engine/harvest.ts#headerMismatchOutcome` | yes | yes | yes | harvest completion |
| `src/farmbench/engine/harvest.ts#rockIngestionOutcome` | yes | yes | yes | harvest completion |
| `src/farmbench/engine/harvest.ts#drydownMoisture` / `#moistureDiscountCents` / `#harvestGrade` | yes | yes | yes | harvest settlement |
| `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` | yes | yes | yes | harvest completion |
| `src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct` | yes | yes | yes | harvest settlement |
| `src/farmbench/engine/drying.ts#safeStorageMoisture` | yes | yes | yes | storage/grading |
| `src/farmbench/engine/drying.ts#estimateDrying` | yes | yes | yes | drying |
| `src/farmbench/engine/drying.ts#planDryerBatch` | yes | yes | yes | `dry_batch` |
| `src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct` | yes | yes | yes | aeration |
| `src/farmbench/engine/drying.ts#mycotoxinRiskIndex` | yes | yes | yes | `effectiveGradeForLot` |
| `src/farmbench/engine/drying.ts#effectiveGradeForLot` | yes | yes | yes | sale grading |
| `src/farmbench/engine/drying.ts#binEntryAllowed` | yes | yes | yes | `authorizeStorageEntry` |
| `src/farmbench/engine/drying.ts#grainNightShrinkLoss` | yes | yes | yes | market-system Night |
| `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk` | yes | yes | yes | market-system Night |
| `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare` | yes | yes | yes | `grainNightShrinkLoss` |
| `src/farmbench/engine/storage-logistics.ts#binSpoilageLossBu` | yes | yes | yes | `grainNightShrinkLoss` |
| `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` | yes | yes | yes | market-system Night |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | yes | all sale outlets |
| `src/farmbench/engine/elevator.ts#buildSettlementTicket` | yes | yes | yes | settle_elevator / logistics |
| `src/farmbench/engine/elevator.ts#severeMoistureGate` (shared) | yes | yes | yes | every grain outlet |
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | yes | yes | yes | dispatcher |
| `src/farmbench/tools/registry.ts#providerVisibleTools` | yes | yes | yes | provider surface |
| `src/farmbench/tools/registry.ts#availableToolsForState` | yes | yes | yes | phase/domain gating |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | provider schema |
| `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | yes | arg normalization |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | yes | yes | validation |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | yes | dispatch |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | observations |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | tick loop |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | double-entry books |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | NAV scoring |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | invariants |

## Crop-specific constants verified

| Fact | Value | Source |
|---|---|---|
| Catalog ID / display name | `winter_wheat` / `Winter wheat` | `catalog/data/crops/winter_wheat.json` |
| GDD basis | base 0 °C, upper 25 °C, 1,650 °C-days, season | same |
| Vernalization flag | `vernalization_included: true` (only crop) | same |
| Seed rate | 1,350,000 seeds/ac; final stand fraction 0.85 | same |
| FS25 reference rate | 308 L/ha | same |
| Planting window / optimum | Aug 25 – Oct 5 / Sep 1 – 20 | same |
| Harvest window / offset | Jul 5 – 20, `year_offset: 1` | same |
| Yield ceiling | 80 bu/ac | same |
| Base price | 600¢/bu spot reference | same |
| Flags | `stubble_crop`, `storage_sensitive`, `straw_yielding` | same |
| Nitrogen reference | 90 lb/ac | same |
| Grain handling | 18–23% harvest moisture, 12–13.5 safe, 16% severe gate, 60 lb/bu test weight | `catalog/data/grain-handling.json` |
| Small-grain Ky | overall 1.0, boot–anthesis 1.3 | `engine/yield.ts#WATER_STRESS_KY` |
| Chilling requirement | 600 hours; models 24 h/night below 7 °C soil, 15% on warm nights | `phenology.ts`, `chill-photoperiod.ts` |
| Final planting day | 290 (Jan-based) | `timing-curves.ts#FINAL_PLANTING_DAYS` |
| Contract fallback | 0.8 for `winter_wheat` without signed buyer | `timing-curves.ts#CONTRACT_FALLBACK_FACTOR` |
| Varieties | single `winter-wheat-early`, 1650 GDD | `engine/varieties.ts#VARIETIES` |
| Sale channels | `spot_elevator`, `coop_contract`, `direct_csa`, `food_hub` include `winter_wheat` | `catalog/data/markets/markets.json` |
| Straw byproduct | `straw-bedding` kg lot, 12¢/kg | `crop-completion-harvest.ts`, `products/bedding.json` |

## lat.md references checked

`crops.md`, `crop-operations.md`, `catalog.md`, `catalog-domains.md`, `land-water.md`,
`weather.md`, `nutrient-herd-detail.md`, `scheduler.md`, `machinery-labor.md`,
`marketing-channels.md`, `events-markets.md`, `finance.md`, `tool-catalog.md`,
`tool-domains.md`, `tool-plumbing.md`, `tools.md`, plus root `README.md` and
`CHANGELOG.md`. All are present and consistent with the current implementation notes.

## Run parameters / evidence caveat

No fixed-seed dispatcher run was performed in this pass (operator authorization not
given), so no seed, ruleset, opening scenario or opening-state hash is attached;
all evidence is source-verified only. The horizon arithmetic above assumes the
default 365-day run (`days = 365`, `yearIndex = 0`) and the `season --days 730`
option. Committed artifacts and prior reports were not used to establish current
status.

## Summary

- Anchors checked: 80+ (all present)
- Zero-caller anchors: 1 (`weatherYearFor` — WW-05)
- Runtime probe: not performed
- Source-derived impossibilities found: 1 (WW-01, 365-day horizon)
- Economic unviability found: 1 (WW-02, seed price)

