# Verification — corn (`corn`)

## Execution limits statement

No runtime probe was executed. No dispatcher probe, test suite, lint, typecheck, `lat check`, full check chain, or live provider was run for this audit. No source, test, catalog, config, prompt, `lat.md/`, README, CHANGELOG, or other result folder was modified. All conclusions are **source-verified** or **committed-artifact**; none is `runtime-probed`. No authorized fixed-seed public-dispatcher probe exists to record (no operator authorization was given).

## Run identity used for every claim

- Seeds checked in source/artifacts: `1`, `2`, `3`. Ruleset: `standard`. Horizon: 365 days, with 730 days for year-boundary and next-season assertions.
- Opening scenario: `src/farmbench/engine/scenario.ts#buildStartingState`, field `F-001` (40 ac), `cropStand.cropId = corn`.
- observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`.
- `realism_v1` considered only for microclimate/frost-pocket seams and recorded as advisory, not promoted into the `standard` verdict.

## Source-derived checks performed

1. Catalog truth read directly: `src/farmbench/catalog/data/crops/corn.json` (GDD 10/30/1425, plant Apr 15–Jun 5 / opt Apr 25–May 20, harvest Sep 20–Nov 10, 220 bu/ac, 460¢/bu, N ref 148 lb/ac, `storage_sensitive`, all provenance `confidence: low`).
2. Committed thresholds read: `src/farmbench/catalog/data/grain-handling.json` corn profile — ideal harvest 15–20%, drying gate 15%, severe moisture 22%, safe storage 13–15%, short-term holding 24–48 h, test weight 56 lb/bu; soybean reference profile used only for rotation comparison.
3. Alias and schema membership: `src/farmbench/catalog/schemas.ts#CROP_IDS` includes `corn`; `src/farmbench/catalog/crops.ts#findCropDefinition`, `#STORAGE_SENSITIVE_CROP_IDS`, `#SPECIALTY_CROP_IDS`; `src/farmbench/catalog/seed-populations.ts#SEED_BUSHEL_CROP` includes `corn`.
4. Caller chains verified with grep: `applyCropWorkOrderCompletion` (scheduler + co-op + contractor hooks), `advancePestPressure` (agronomy), `advanceWeedSeedbank` (agronomy/soil), `legumeNCreditForCrop` (harvest completion), `continuousCornYieldFactor` (yield), `rotationPathogenPressure` (crop-quality), `effectiveGradeForLot` (markets/logistics/market-channels/Night), `settledLotPriceCents` (market paths and all sale tools), `binEntryAllowed` (bin-entry + operations), `clearWetClockIfDry` (drying + automation + night).
5. Advisory-only helpers identified by absence of production callers: `lodgingLossFactor`, `waterStressFactor` (see findings F-CORN-01/02).

## Symbols verified in current source

`loadCropCatalog`, `findCropDefinition`, `STORAGE_SENSITIVE_CROP_IDS`, `SPECIALTY_CROP_IDS`, `CROP_IDS`, `seedPopulationForCrop`, `SEED_BUSHEL_CROP`, `buildStartingState`, `plantingWindowsForCrop`, `plantingWindowDeadlines`, `outsideCatalogWindowWarning`, `plantingFrostStandFails`, `isBoundWorkOrder`, `PLANTING_SLOPES`, `plantingDateYieldFactor`, `calibratedPlantingYieldFactor`, `calibratedPlantingCropForCrop`, `CALIBRATED_PLANTING_WINDOWS`, `soilTemperatureGate`, `calibratedPlantingSoilTempGate`, `FINAL_PLANTING_DAYS`, `finalPlantingCoverage`, `FINAL_PLANTING_VOID_FACTOR`, `crustingEmergenceLossFraction`, `replantTriggered`, `replantEconomics`, `frostKillFactor`, `greenSnapFactor`, `MULCH_BONUS_CROPS`, `floweringHeatYieldFactor`, `shatterLossFactor`, `lodgingLossFactor`, `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR`, `createCropStand`, `gddForDay`, `stageForGdd`, `stageForStandGdd`, `advanceStandDayWithClimate`, `effectiveGddForDay`, `predictedFloweringDayFor`, `dailyQualityProduct`, `WATER_STRESS_KY`, `etDeficitYieldFactor`, `waterStressFactor`, `nitrogenStressFactor`, `continuousCornYieldFactor`, `hailDamageFactor`, `diseaseSeverityYieldFactor`, `lodgingStressFactor`, `waterStressKyDiagnostics`, `dailyWeather`, `fieldWeatherProfileForField`, `applyCropNutrientUptake`, `cumulativeBetaUptake`, `betaUptakePeak`, `fertilizerNutrientApplication`, `dailyDenitrificationLossKgHa`, `advanceWeedSeedbank`, `DEFAULT_WEED_SEEDBANK`, `weedStageFromSeedbank`, `mechanicalSeedbankAfter`, `compactionUplift`, `applyCropWorkOrderCompletion`, `harvestToInventory`, `combineLossFromSettings`, `headerMismatchOutcome`, `rockIngestionOutcome`, `drydownMoisture`, `moistureDiscountCents`, `estimateFieldHarvestMoisturePct`, `moistureCoupledHarvestLossPct`, `grainGradeAfterDrying`, `grainGradeAfterStorageDays`, `rotationPathogenPressure`, `GRADE_DISCOUNTS`, `estimateDrying`, `safeStorageMoisture`, `mycotoxinRiskIndex`, `grainNightShrinkLoss`, `binEntryAllowed`, `effectiveGradeForLot`, `clearWetClockIfDry`, `binMixingSpoilageShare`, `siloHeatingRisk`, `advanceWetHoldingClocks`, `binSpoilageLossBu`, `storageCapacityAvailable`, `advancePestPressure`, `pestGraduatedLossShare`, `diseaseInfectionPressure`, `pestSettledValueFactor`, `pestObservationAlerts`, `settledLotPriceCents`, `buildSettlementTicket`, `buildObservation`, `namedDeadlines`, `noticeEnablingTool`, `runTick`, `CANONICAL_SYSTEM_ORDER`, `postLedgerEntry`, `computeNav`, `forcedLiquidationNav`, `scoreFarmRun`, `assertStateInvariants`, `TOOL_REGISTRY`, `exportToolSchemas`, `availableToolsForState`, `invokeTool`, `validateToolArgs`, `normalizeToolArgKeys`.

## Year-boundary and replay assertions (source-derived, not probed)

- Day 365/730: no source path deletes `F-001.cropStand` failure, compaction, `weedSeedbank`, pathogen pressure, lot moisture/grade, receivables or liabilities at phase/crop-year rollover.
- A mature unharvested `corn` stand remains a stand (valued by `src/farmbench/engine/crop-valuation.ts#growingCropValueCents`) and is never minted into a grain lot or cash by rollover.
- Duplicate scheduler completion, reflection retry and `invokeTool` replay cannot double-post seed, crop effects, spoilage or NAV: completion is keyed by order id, haul uses deterministic `L-<order.id>-ELEV`, snapshots deduplicate `(run_id, tick, state_hash)`, and `uniqueNoticeId` deduplicates notices.
- `assertStateInvariants` runs at Night close, guarding quantity/safe-integer and catalog-reference invariants.

## Seed and ruleset identity

All cited numbers are from catalog JSON or engine constants and are ruleset-independent under `standard`; seeds 1–3 are represented only by the committed reference artifact, not by a re-executed run. `realism_v1` zones/cohorts are not mixed into `standard` claims.

## What remains unverified

- Dispatcher-level success of any plant/spray/harvest/store/sale call chain (no runtime probe authorized).
- Monotonic degradation across an actual multi-season run; the claim is derived from per-tick clamps and single-writer stamps in source.
- Economic profitability of any neglected or recovered corn chain; fixed-cost/yield calibration is externally sourced and the reference year is unprofitable on all three seeds.
- Committed-artifact magnitudes are provisional (`confidence: low`) estimates, not calibrated agronomic truth.
