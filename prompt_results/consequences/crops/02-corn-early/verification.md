# Verification — corn early hybrid (`corn_early`)

## Execution limits statement

No runtime probe was executed. No dispatcher probe, test suite, lint, typecheck, `lat check`, full check chain, or live provider was run. No source, test, catalog, config, prompt, `lat.md/`, README, CHANGELOG, or other result folder was modified. All claims are **source-verified** or **committed-artifact**; none is `runtime-probed`. No authorized fixed-seed public-dispatcher probe was recorded (no authorization given).

## Run identity

- Seeds `1`, `2`, `3` as recorded in the committed reference; ruleset `standard` for all verdicts. `realism_v1` considered only for frost-pocket microclimate claims and marked advisory.
- Opening state: `src/farmbench/engine/scenario.ts#buildStartingState`, field `F-001` (40 ac). observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon 365 days / 730 days for year boundary.
- Catalog truth read directly: `src/farmbench/catalog/data/crops/corn_early.json` (GDD 10/30/1250, plant Apr 10–May 25 / opt Apr 15–May 5, harvest Sep 5–Oct 15, 195 bu/ac, 460¢/bu, N ref 150 lb/ac, `storage_sensitive`, water peak `tassel`; all `confidence: low`).
- Variety truth: `src/farmbench/engine/varieties.ts#varietiesForCrop`, SKU `corn_early_95rm` — 92 RM, 1,150 GDD, cold tolerance 0.75, disease resistance **0.55**, seed cost 9,408¢/ac, yield potential factor 0.96; catalog `src/farmbench/catalog/data/varieties/varieties.json` and `src/farmbench/catalog/data/products/seed.json#seed-corn_early`.

## Alias call sites verified (grep-confirmed)

- `src/farmbench/catalog/seed-populations.ts#SEED_BUSHEL_CROP`: `corn_early: 'corn'`.
- `src/farmbench/engine/timing-curves.ts#calibratedPlantingCropForCrop`: `corn_early → corn` (**gap F-CE-01**).
- `src/farmbench/engine/markets.ts#marketCrop`: `corn_early → corn` (price only).
- `src/farmbench/engine/elevator.ts#buildSettlementTicket`: `lot.productId === 'corn_early' ? 'corn'` (moisture/drying gate).
- `src/farmbench/engine/crop-completion-harvest.ts`: `crop.id === 'corn_early' && profile.crop_id === 'corn'` (handling profile / drydown).
- `src/farmbench/engine/specialty-contracts.ts#isApprovedSeedSku`: `seed-corn_early → seed-corn` (IP approved SKU).
- `src/farmbench/engine/crop-completion.ts#resolveVarietyTraits` and `#plateMeterEstablishmentFactor`: `corn_early → corn` for catalog row / plate base.
- `src/farmbench/engine/pests.ts`: `cropIds` include `corn_early` with `corn` for graduated disease pressure.
- `src/farmbench/engine/drying.ts#effectiveGradeForLot` and `#clearWetClockIfDry`: exact `crop_id === lot.productId`, **no alias** (**gap F-CE-02**). `catalog/data/grain-handling.json` has no `corn_early` profile.

## Symbols verified in current source

`loadCropCatalog`, `findCropDefinition`, `STORAGE_SENSITIVE_CROP_IDS`, `SPECIALTY_CROP_IDS`, `CROP_IDS`, `seedPopulationForCrop`, `SEED_BUSHEL_CROP`, `varietiesForCrop`, `buildStartingState`, `plantingWindowsForCrop`, `plantingWindowDeadlines`, `outsideCatalogWindowWarning`, `plantingFrostStandFails`, `isBoundWorkOrder`, `PLANTING_SLOPES`, `plantingDateYieldFactor`, `calibratedPlantingYieldFactor`, `calibratedPlantingCropForCrop`, `CALIBRATED_PLANTING_WINDOWS`, `soilTemperatureGate`, `calibratedPlantingSoilTempGate`, `FINAL_PLANTING_DAYS`, `finalPlantingCoverage`, `FINAL_PLANTING_VOID_FACTOR`, `crustingEmergenceLossFraction`, `replantTriggered`, `replantEconomics`, `frostKillFactor`, `MULCH_BONUS_CROPS`, `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR`, `shatterLossFactor`, `lodgingLossFactor`, `createCropStand`, `gddForDay`, `stageForGdd`, `stageForStandGdd`, `advanceStandDayWithClimate`, `predictedFloweringDayFor`, `WATER_STRESS_KY`, `etDeficitYieldFactor`, `nitrogenStressFactor`, `diseaseSeverityYieldFactor`, `hailDamageFactor`, `waterStressKyDiagnostics`, `dailyWeather`, `fieldWeatherProfileForField`, `applyCropNutrientUptake`, `cumulativeBetaUptake`, `dailyDenitrificationLossKgHa`, `advanceWeedSeedbank`, `weedStageFromSeedbank`, `mechanicalSeedbankAfter`, `compactionUplift`, `applyCropWorkOrderCompletion`, `resolveVarietyTraits`, `harvestToInventory`, `combineLossFromSettings`, `rockIngestionOutcome`, `drydownMoisture`, `moistureDiscountCents`, `estimateFieldHarvestMoisturePct`, `moistureCoupledHarvestLossPct`, `grainGradeAfterDrying`, `grainGradeAfterStorageDays`, `rotationPathogenPressure`, `specialtyCropEconomicsBand`, `specialtyCropBand`, `GRADE_DISCOUNTS`, `estimateDrying`, `safeStorageMoisture`, `mycotoxinRiskIndex`, `grainNightShrinkLoss`, `binEntryAllowed`, `effectiveGradeForLot`, `clearWetClockIfDry`, `aerationEquilibriumMoisturePct`, `binMixingSpoilageShare`, `siloHeatingRisk`, `advanceWetHoldingClocks`, `binSpoilageLossBu`, `advancePestPressure`, `diseaseInfectionPressure`, `pestSettledValueFactor`, `settledLotPriceCents`, `buildSettlementTicket`, `identityPreservedSettlementCents`, `SPECIALTY_PROGRAMME_TERMS`, `isApprovedSeedSku`, `offTypeToleranceMet`, `OFF_TYPE_TOLERANCE_PCT`, `specialtyIdentityGates`, `buildObservation`, `namedDeadlines`, `noticeEnablingTool`, `runTick`, `CANONICAL_SYSTEM_ORDER`, `postLedgerEntry`, `computeNav`, `scoreFarmRun`, `assertStateInvariants`, `TOOL_REGISTRY`, `exportToolSchemas`, `availableToolsForState`, `invokeTool`.

## Year-boundary and replay assertions (source-derived)

- Day 365/730: no source path heals a failed hybrid stand, changes its 1250 GDD target, clears `weedSeedbank`/pathogen pressure/compaction, resets lot grade/moisture, or deletes receivables/liabilities.
- An unharvested hybrid past Oct 15 remains a stand valued by `src/farmbench/engine/crop-valuation.ts#growingCropValueCents`; no grain or straw lot and no cash is minted at rollover.
- Duplicate completion, reflection retry and `invokeTool` replay cannot double-post the cheaper seed, crop effects, spoilage or NAV: order-id-keyed completion, deterministic haul received-lot id, snapshot dedup on `(run_id, tick, state_hash)`, and `uniqueNoticeId`.
- Seed-SKU normalization in `isApprovedSeedSku` is a read-only gate and posts no settlement entry by itself.

## Seed and ruleset identity

All cited numbers are catalog/engine constants, ruleset-independent under `standard`; seeds 1–3 appear only in the committed reference artifact, not in a re-executed run. `realism_v1` frost-pocket truth is not mixed into `standard` claims.

## What remains unverified

- Dispatcher success of any plant/spray/harvest/store/sale/IP call chain (no probe).
- The `corn` versus `corn_early` frost-escape counterfactual under the same seeded frost event; this is a calendar + curve claim only, and the distinct hybrid curve is currently bypassed (F-CE-01).
- Whether the `isApprovedSeedSku` normalization combined with `specialtyIdentityGates` actually refuses an off-type hybrid IP lot at runtime (F-CE-03).
- Profitability of the hybrid trade-off; fixed-cost/yield calibration is externally sourced and the reference year is unprofitable on seeds 1–3.
- All catalog magnitudes are provisional (`confidence: low`) estimates.
