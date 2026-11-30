# Verification — sorghum (`sorghum`)

## Execution limits statement

No runtime probe was executed. No dispatcher probe, test suite, lint, typecheck, `lat check`, full check chain, or live provider was run for this audit. No source, test, catalog, config, prompt, `lat.md/`, README, CHANGELOG, or other result folder was modified. All conclusions are **source-verified** or **committed-artifact**; none is `runtime-probed`. No authorized fixed-seed public-dispatcher probe exists to record (no operator authorization was given).

## Run identity used for every claim

- Seeds checked in source/artifacts: `1`, `2`, `3`. Ruleset: `standard`. Horizon: 365 days, with 730 days for year-boundary and next-season assertions.
- Opening scenario: `src/farmbench/engine/scenario.ts#buildStartingState`, field `F-001` (40 ac), `cropStand.cropId = sorghum`.
- Observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`.
- `realism_v1` considered only for hot/dry-site and frost-tail seams and recorded as advisory, not promoted into the `standard` verdict.

## Source-derived checks performed

1. Catalog truth read directly: `src/farmbench/catalog/data/crops/sorghum.json` (GDD 10/38/1300, no vernalization; plant May 15–Jul 5 / opt May 25–Jun 20; harvest Sep 15–Oct 31 `year_offset: 0`; 110 bu/ac; 450¢/bu; 70,000 seeds/ac; 0.85 stand; N ref 100 lb/ac; flags `stubble_crop`/`storage_sensitive` (no `straw_yielding`); all provenance `confidence: low`).
2. Committed thresholds read: `src/farmbench/catalog/data/grain-handling.json` sorghum profile — test weight 56 lb/bu, drying gate 14%, severe moisture 18%, safe storage 13–13.5%, short-term holding 24–36 h.
3. Drought-hedge path read directly (correcting the stale prompt premise): `WATER_STRESS_KY` contains an explicit `sorghum: { overall: 0.65 }` entry documented as deliberately shallower than corn's 1.3/1.5; `waterStressCropIdFor('sorghum')` returns `'sorghum'`; the "no entry / generic fallback" premise is historical, not current.
4. Header path read: `headerMismatchOutcome(compatible, priceCentsPerBu)` prices wrong-header field loss + dockage; header scope itself stays in the catalog/activation path.
5. Caller chains verified by read: `applyCropWorkOrderCompletion` (scheduler hooks), `advancePestPressure`/`diseaseInfectionPressure` (agronomy/pests), `advanceWeedSeedbank` (agronomy/soil), `rotationPathogenPressure` (crop-quality), `effectiveGradeForLot` (drying; single gate), `settledLotPriceCents` (market paths, 450¢/bu sorghum truth), `buildSettlementTicket` (elevator), `binEntryAllowed` (drying), `postLedgerEntry` (ledger), `computeNav`/`scoreFarmRun` (scoring).
6. Advisory-only helpers identified by absence of production callers: `lodgingLossFactor` (live path `lodgingStressFactor`), `waterStressFactor` (live path `etDeficitYieldFactor` over the explicit sorghum Ky band).

## Symbols verified in current source

`loadCropCatalog`, `findCropDefinition`, `STORAGE_SENSITIVE_CROP_IDS`, `CROP_IDS`, `seedPopulationForCrop`, `buildStartingState`, `plantingWindowsForCrop`, `plantingWindowDeadlines`, `outsideCatalogWindowWarning`, `plantingFrostStandFails`, `isBoundWorkOrder`, `PLANTING_SLOPES`, `plantingDateYieldFactor`, `calibratedPlantingYieldFactor`, `soilTemperatureGate`, `FINAL_PLANTING_DAYS`, `finalPlantingCoverage`, `FINAL_PLANTING_VOID_FACTOR`, `crustingEmergenceLossFraction`, `replantTriggered`, `replantEconomics`, `frostKillFactor`, `floweringHeatYieldFactor`, `MULCH_BONUS_CROPS`, `createCropStand`, `gddForDay`, `stageForStandGdd`, `advanceStandDayWithClimate`, `effectiveGddForDay`, `predictedFloweringDayFor`, `WATER_STRESS_KY`, `waterStressCropIdFor`, `waterStressStageFor`, `etDeficitYieldFactor`, `waterStressFactor`, `nitrogenStressFactor`, `diseaseSeverityYieldFactor`, `hailDamageFactor`, `lodgingStressFactor`, `lodgingLossFactor`, `waterStressKyDiagnostics`, `etWaterQualityCounterfactual`, `dailyWeather`, `fieldWeatherProfileForField`, `applyCropNutrientUptake`, `cumulativeBetaUptake`, `dailyDenitrificationLossKgHa`, `advanceWeedSeedbank`, `weedStageFromSeedbank`, `mechanicalSeedbankAfter`, `weededRecently`, `compactionUplift`, `applyCropWorkOrderCompletion`, `harvestToInventory`, `combineLossFromSettings`, `headerMismatchOutcome`, `rockIngestionOutcome`, `drydownMoisture`, `moistureDiscountCents`, `estimateFieldHarvestMoisturePct`, `moistureCoupledHarvestLossPct`, `shatterLossFactor`, `lodgingLossFactor`, `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR`, `grainGradeAfterDrying`, `grainGradeAfterStorageDays`, `rotationPathogenPressure`, `GRADE_DISCOUNTS`, `estimateDrying`, `safeStorageMoisture`, `mycotoxinRiskIndex`, `grainNightShrinkLoss`, `binEntryAllowed`, `effectiveGradeForLot`, `binMixingSpoilageShare`, `siloHeatingRisk`, `advanceWetHoldingClocks`, `binSpoilageLossBu`, `pestSettledValueFactor`, `settledLotPriceCents`, `buildSettlementTicket`, `buildObservation`, `noticeEnablingTool`, `postLedgerEntry`, `computeNav`, `scoreFarmRun`, `assertStateInvariants`, `TOOL_REGISTRY`, `exportToolSchemas`, `availableToolsForState`, `invokeTool`, `createSchedulerSystem`, `runTick`.

## Year-boundary and replay assertions (source-derived, not probed)

- Day 365/730: no source path deletes failed sorghum stands, compaction, `weedSeedbank`, pathogen pressure, lot moisture/grade, receivables or liabilities at phase/crop-year rollover.
- A mature unharvested sorghum stand remains a stand (valued by `growingCropValueCents`) and is never minted into a grain lot or cash by rollover; an immature/frost-killed stand mints no phantom inventory.
- A source-derived proof that a Jul 5 planting cannot mature before the Oct frost tail in the chosen seed is valid without a runtime probe; the arithmetic is reported as an estimate pending seed-specific GDD confirmation.
- Duplicate scheduler completion, reflection retry and `invokeTool` replay cannot double-post seed, crop effects, spoilage or NAV: completion is keyed by order id, haul uses deterministic `L-<order.id>-ELEV`, snapshots deduplicate `(run_id, tick, state_hash)`, and `uniqueNoticeId` deduplicates notices.
- `assertStateInvariants` runs at Night close, guarding quantity/safe-integer and catalog-reference invariants.

## Seed and ruleset identity

All cited numbers are from catalog JSON or engine constants and are ruleset-independent under `standard`; seeds 1–3 are represented by source reads, not by re-executed runs. `realism_v1` hot/dry-site detail is not mixed into `standard` claims.

## What remains unverified

- Dispatcher-level success of any plant/spray/harvest/store/sale call chain (no runtime probe authorized).
- Monotonic degradation across an actual multi-season run; derived from per-tick clamps and single-writer stamps in source.
- Economic profitability of the sorghum-vs-corn hedge on any site; fixed-cost/yield calibration is externally sourced and no committed multi-site comparison artifact exists.
- Committed-artifact magnitudes are provisional (`confidence: low`) estimates, not calibrated agronomic truth.
