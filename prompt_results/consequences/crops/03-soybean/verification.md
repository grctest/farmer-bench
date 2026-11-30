# Verification — soybean (`soybean`)

## Execution limits statement

No runtime probe was executed. No dispatcher probe, test suite, lint, typecheck, `lat check`, full check chain, or live provider was run. No source, test, catalog, config, prompt, `lat.md/`, README, CHANGELOG, or other result folder was modified. All claims are **source-verified** or **committed-artifact**; none is `runtime-probed`. No authorized fixed-seed public-dispatcher probe was recorded (no authorization given).

## Run identity

- Seeds `1`, `2`, `3` as recorded in the committed reference; ruleset `standard` for all verdicts. `realism_v1` considered only for pollination and late-autumn moisture seams and marked advisory.
- Opening state: `src/farmbench/engine/scenario.ts#buildStartingState`, field `F-001` (40 ac). observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon 365 days / 730 days for rotation and year-boundary claims.
- Catalog truth read directly: `src/farmbench/catalog/data/crops/soybean.json` (GDD 10/30/1200, plant May 10–Jun 25 / opt May 20–Jun 5, harvest Sep 25–Nov 15, 70 bu/ac, 1,150¢/bu, 140,000 seeds/ac, 0.875 stand, N credit 40 lb/ac, N ref 30 lb/ac, water peak `pod fill`, `pollination_effect: light`, `pollination_dependent`/`storage_sensitive`; all `confidence: low`).
- Committed handling profile: `src/farmbench/catalog/data/grain-handling.json` soybean (ideal harvest 13%, drying gate 13%, severe 18%, safe storage 11–13%, shrink 3%/point, holding 72–120 h, test weight 60 lb/bu).
- Specialty terms: `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` — `ip_soybean` 50¢/bu, `high_oleic_soybean` 75¢/bu, both with off-type tolerance `OFF_TYPE_TOLERANCE_PCT` 0.02.

## Source-derived checks performed

1. Caller-chains verified with grep: `canonicalPollinationFactor` (agronomy tick + harvest completion), `pollinationFactor`/`pollinationSensitivity` (quality, alerts, profit opportunities), `beeHazardYieldFactor` (harvest completion), `soybeanShatterBushelsPerAcre`/`shatterLossFactor` (harvest completion), `applyCropNutrientUptake` (successor crop fertility), `legumeNCreditForCrop` (harvest completion fallback), `rotationPathogenPressure`/`refinedRotationQualityFactor` (quality), `effectiveGradeForLot` (spot/elevator/direct/Night), `settledLotPriceCents` (all sale tools), `identityPreservedSettlementCents`/`specialtyIdentityGates` (specialty tool).
2. N-credit boundary: the harvest completion handler credits `crop.nitrogen_credit_lb_ac ?? legumeNCreditForCrop(crop.id)` only when `crop.id === 'soybean'` and the previous field-history crop is not soybean, then clears the stand; no second credit on replay or consecutive soybean.
3. Advisory-only helpers identified: `lodgingLossFactor`, `waterStressFactor`, `pollinationSensitivityForEffect` (see F-SOY-03). Live counterparts confirmed.
4. Provenance check: provisional constants registered in `src/farmbench/catalog/provisional.ts` and `src/farmbench/catalog/source-register.ts` (e.g. `soybean-gdd-to-maturity-c-days`, `soybean-field-drydown-pct-per-day`, `soybean-planting-loss-late-pct-per-day`, `mature-soybean-moisture-model`).

## Symbols verified in current source

`loadCropCatalog`, `findCropDefinition`, `STORAGE_SENSITIVE_CROP_IDS`, `SPECIALTY_CROP_IDS`, `CROP_IDS`, `seedPopulationForCrop`, `SPECIALTY_PROGRAMME_TERMS`, `identityPreservedSettlementCents`, `isApprovedSeedSku`, `offTypeToleranceMet`, `OFF_TYPE_TOLERANCE_PCT`, `specialtyIdentityGates`, `buildStartingState`, `plantingWindowsForCrop`, `plantingWindowDeadlines`, `outsideCatalogWindowWarning`, `plantingFrostStandFails`, `isBoundWorkOrder`, `PLANTING_SLOPES`, `plantingDateYieldFactor`, `calibratedPlantingYieldFactor`, `calibratedPlantingCropForCrop`, `FINAL_PLANTING_DAYS`, `finalPlantingCoverage`, `FINAL_PLANTING_VOID_FACTOR`, `crustingEmergenceLossFraction`, `replantTriggered`, `replantEconomics`, `frostKillFactor`, `floweringHeatYieldFactor`, `shatterLossFactor`, `lodgingLossFactor`, `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR`, `IP_BACKED_SOYBEAN_PROGRAMMES`, `createCropStand`, `gddForDay`, `stageForStandGdd`, `advanceStandDayWithClimate`, `predictedFloweringDayFor`, `pollinationSensitivity`, `pollinationSensitivityForEffect`, `pollinationFactor`, `bloomSprayHiveRisk`, `canonicalPollinationFactor`, `forageWeatherFactor`, `beeHazardYieldFactor`, `WATER_STRESS_KY`, `etDeficitYieldFactor`, `waterStressFactor`, `nitrogenStressFactor`, `hailDamageFactor`, `diseaseSeverityYieldFactor`, `lodgingStressFactor`, `waterStressKyDiagnostics`, `dailyWeather`, `fieldWeatherProfileForField`, `applyCropNutrientUptake`, `cumulativeBetaUptake`, `dailyDenitrificationLossKgHa`, `advanceWeedSeedbank`, `weedStageFromSeedbank`, `mechanicalSeedbankAfter`, `compactionUplift`, `applyCropWorkOrderCompletion`, `combineLossFromSettings`, `harvestToInventory`, `rockIngestionOutcome`, `drydownMoisture`, `moistureDiscountCents`, `estimateFieldHarvestMoisturePct`, `moistureCoupledHarvestLossPct`, `saturationVaporPressureKpa`, `soybeanEmcMoisturePct`, `soybeanShatterBushelsPerAcre`, `calibratedDrydownRatePctPerDay`, `grainGradeAfterDrying`, `grainGradeAfterStorageDays`, `specialtyCropEconomicsBand`, `ROTATION_INTERVAL_YEARS`, `rotationPathogenPressure`, `refinedRotationQualityFactor`, `legumeNCreditForCrop`, `GRADE_DISCOUNTS`, `estimateDrying`, `safeStorageMoisture`, `mycotoxinRiskIndex`, `aerationEquilibriumMoisturePct`, `grainNightShrinkLoss`, `binEntryAllowed`, `effectiveGradeForLot`, `clearWetClockIfDry`, `binMixingSpoilageShare`, `siloHeatingRisk`, `advanceWetHoldingClocks`, `binSpoilageLossBu`, `advancePestPressure`, `diseaseInfectionPressure`, `pestSettledValueFactor`, `pestObservationAlerts`, `settledLotPriceCents`, `buildSettlementTicket`, `buildObservation`, `namedDeadlines`, `noticeEnablingTool`, `runTick`, `CANONICAL_SYSTEM_ORDER`, `postLedgerEntry`, `computeNav`, `forcedLiquidationNav`, `scoreFarmRun`, `assertStateInvariants`, `TOOL_REGISTRY`, `exportToolSchemas`, `availableToolsForState`, `invokeTool`, `validateToolArgs`, `normalizeToolArgKeys`.

## Rotation and year-boundary assertions (source-derived)

- Day 365/730: no source path heals a failed soybean stand, clears seedbank/pathogen pressure/compaction, removes banked soil N (until successor uptake), resets lot grade/moisture, or deletes receivables/liabilities.
- The 40 lb/ac credit is banked once per crop-year at harvest and guarded against consecutive soybean; an unharvested stand banks no credit and is never minted to inventory or cash.
- Duplicate completion, reflection retry and `invokeTool` replay cannot double-post seed, the N credit, crop effects, spoilage or NAV: order-id-keyed completion, deterministic haul received-lot id, snapshot dedup on `(run_id, tick, state_hash)`, `uniqueNoticeId`.
- `assertStateInvariants` runs at Night close, guarding quantity and safe-integer invariants.

## Seed and ruleset identity

All cited numbers are catalog/engine constants, ruleset-independent under `standard`; seeds 1–3 appear only in the committed reference artifact, not in a re-executed run. `realism_v1` pollination/grid truth is not mixed into `standard` claims.

## What remains unverified

- Dispatcher success of any plant/spray/harvest/store/sale/specialty call chain (no probe).
- Whether a fake food-grade/high-oleic lot label can mint premium cash at the specialty tool; gates are source-verified but combined runtime behaviour is not (F-SOY-01).
- The standalone-harvest versus rotation-role counterfactual under the same seed, including that the +2% rotation quality reaches a following crop only through live callers.
- Profitability of the dual role; fixed-cost/yield calibration is externally sourced and the reference year is unprofitable on seeds 1–3.
- All catalog magnitudes are provisional (`confidence: low`) estimates.
