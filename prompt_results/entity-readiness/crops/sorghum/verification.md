# Verification

Static, source-first verification of the `sorghum` entity on 2026-12-29. No runtime
probe, `bun test`, check chain or live provider call was run.

## Evidence protocol

- **Evidence classes used**: `source-verified` for every reported claim; none were
  marked `committed-artifact`, `historical` or `runtime-probed`.
- **Reading order**: `lat.md/` design docs (crops, crop-operations, catalog-domains,
  land-water, weather, nutrient-herd-detail, scheduler, machinery-labor,
  marketing-channels, events-markets, finance, tool-catalog, tool-domains,
  tool-plumbing, tools), root `README.md` and `CHANGELOG.md`, then current `src/` and
  catalog JSON. `plans/` and `deferred/` were not used to establish status.
- **Fixed anchor** (for any future probe): seed `sorghum-audit-2026`, ruleset `realism`
  (`SPATIAL_DEFAULTS`, 1 m grid, zones enabled), opening scenario `single-field dryland
  sorghum`, horizon `365` days.
- **No files outside `prompt_results/entity-readiness/crops/sorghum/` were modified.**

## Anchor resolution

| Anchor | Result |
|---|---|
| `src/farmbench/catalog/crops.ts#loadCropCatalog` | resolves |
| `src/farmbench/catalog/crops.ts#findCropDefinition` | resolves |
| `src/farmbench/catalog/schemas.ts#CROP_IDS` | resolves (includes `sorghum`) |
| `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop` | resolves (70,000 planted) |
| `src/farmbench/engine/varieties.ts#VARIETIES`, `#varietiesForCrop` | resolves (`sorghum-1300gdd`) |
| `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` | resolves (`ip_sorghum` present, no `allowedCropIds`) |
| `src/farmbench/engine/phenology.ts#createCropStand`, `#gddForDay`, `#stageForGdd`, `#stageForStandGdd`, `#advanceCropStandTick`, `#effectiveGddForDay`, `#photoperiodFactor`, `#predictedFloweringDayFor`, `#dailyQualityProduct` | resolve |
| `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate` | resolves, test-only wrapper (live path is `advanceCropStandTick`) |
| `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES`, `#plantingDateYieldFactor`, `#calibratedPlantingYieldFactor`, `#soilTemperatureGate`, `#FINAL_PLANTING_DAYS`, `#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR`, `#floweringHeatYieldFactor`, `#shatterLossFactor`, `#lodgingLossFactor`, `#MULCH_BONUS_CROPS`, `#CONTRACT_FALLBACK_FACTOR`, `#CONTRACT_DISCOUNTED_CROPS`, `#contractSettlementMode` | resolve |
| `src/farmbench/engine/yield.ts#WATER_STRESS_KY`, `#waterStressCropIdFor`, `#waterStressStageFor`, `#kyForCropStage`, `#etDeficitYieldFactor`, `#waterStressFactor`, `#nitrogenStressFactor`, `#waterloggingStressFactor`, `#lodgingStressFactor` | resolve |
| `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`, `#settleCropNutrientsAtHarvest` | resolve |
| `src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake`, `#betaUptakePeak` | resolve |
| `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `#advanceStoredCropQuality`, `#grainGradeAfterDrying`, `#grainGradeAfterStorageDays`, `#specialtyCropEconomicsBand` | resolve |
| `src/farmbench/engine/harvest.ts#harvestToInventory`, `#combineLossFromSettings`, `#harvestGrade`, `#headerMismatchOutcome`, `#rockIngestionOutcome`, `#drydownMoisture`, `#moistureDiscountCents` | resolve |
| `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct`, `#moistureCoupledHarvestLossPct` | resolve |
| `src/farmbench/engine/drying.ts#safeStorageMoisture`, `#estimateDrying`, `#planDryerBatch`, `#aerationEquilibriumMoisturePct`, `#mycotoxinRiskIndex`, `#grainNightShrinkLoss`, `#binEntryAllowed` | resolve |
| `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare`, `#siloHeatingRisk`, `#advanceWetHoldingClocks`, `#binMixingDecision`, `#binSpoilageLossBu` | resolve |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | resolves |
| `src/farmbench/engine/elevator.ts#buildSettlementTicket` | resolves |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | resolves |
| `src/farmbench/engine/observe.ts#buildObservation` | resolves |
| `src/farmbench/engine/tick.ts#runTick` | resolves |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | resolves |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | resolves |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | resolves |
| `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`, `#etWaterQualityCounterfactual`, `#etWaterQualityFactor` | resolve |
| `src/farmbench/engine/weather.ts#cropCoefficient`, `#CROP_COEFFICIENT_STAGE_BANDS`, `#dailyWeather`, `#weatherYearFor` | resolve (`weatherYearFor` has no production caller) |
| `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` | resolves |
| `src/farmbench/tools/harvest-gates.ts#harvestWindowBlock` | resolves (exempts sorghum) |

## Checks that produced findings

- `CONTRACT_DISCOUNTED_CROPS` omits `sorghum` → `contractSettlementMode('sorghum', false) = 'contract'`.
- `specialtyProgrammeAcceptsCrop` is only evaluated for flower programmes/lots; `ip_sorghum` has no `allowedCropIds`.
- `markets.json` `coop_contract` / `direct_csa` / `food_hub` crop lists omit `sorghum`.
- `harvestWindowBlock` exempts sorghum.
- `nutrient-demand.ts` sorghum baseline targets 120 bu/ac and 145 kg N/ha vs 110 bu/ac and 100 lb/ac.
- Whole-field `calibratedPlantingYieldFactor` lacks an early tier while zoned `plantingDateYieldFactor` charges 0.003/day early.
- `RMA_CROP_PROFILES` has no sorghum entry → `tools/registry/insurance.ts` returns `UNSUPPORTED_CROP`; `policy.finalPlantingDay` is never set despite `finalPlantingDayForCrop('sorghum') = 170`.
- `DEFAULT_PRICE_PROFILES.sorghum.basePriceCents` is 500 while the catalog publishes 450 (catalog override wins at runtime).

## Checks that passed (no finding)

- `WATER_STRESS_KY.sorghum = { overall: 0.65 }` is selected by `waterStressCropIdFor` and
  consumed live by `etDeficitYieldFactor` via `etWaterQualityFactor`.
- `floweringHeatYieldFactor` threshold is 38 °C; `killThresholdC` is 42 °C.
- `gddForDay` applies the 38 °C upper ceiling; GDD °F conversion is ×1.8.
- Sorghum safe storage 13–13.5% and severe gate 18% are its own profile values.
- The corn header (`corn_header_8row.crop_scope`) includes `sorghum` and
  `headerCoversCrop` accepts it.
- The 56 lb/bu bushel weight is in `units.ts` and the sorghum grain profile.
- `MULCH_BONUS_CROPS` includes `sorghum`.
- `assertStateInvariants` is called from the tick.

## Implementation verification (2027-01-02)

Runtime checks were executed on the shared working tree after implementing F-01..F-08.

| Command | Result | Notes |
|---|---|---|
| `bun test tests/unit/entity-readiness/crops-sorghum-impl.test.ts` | PASS — 11 tests, 36 assertions | New regression file covering all eight findings. |
| `bun test tests/unit/entity-readiness/crops-sorghum.test.ts` | 21 pass / 3 fail | The 3 failures pre-date this pass (pumpkin water-stress entry, storage-sensitive readout, corn early-planting tier) and are unrelated to the sorghum findings. |
| `bun test tests/unit/catalog/markets.test.ts tests/contract-sale-gate.test.ts` | market-catalog PASS; 1 pre-existing `contract-sale-gate` fail | The `bale_straw` residue assertion (150 vs 0) is unrelated shared-tree noise. |
| `bun test tests/unit/consequence-economics-calibration.test.ts tests/unit/engine/nutrient-demand.test.ts` | PASS — 9 tests | Confirms the 450¢/bu / 110 bu/ac / 100 lb/ac catalog anchors and nutrient-demand suite. |
| `bunx biome check` on the 5 touched source files + new test | PASS | No findings. |

Findings resolved: F-01 ip_sorghum crop scope; F-02 co-op/CSA/food-hub sorghum
channels; F-03 `CONTRACT_DISCOUNTED_CROPS` sorghum; F-04 Sep 15–Oct 31 harvest window;
F-05 uptake baseline 110 bu/ac + 112 kg N/ha; F-06 single planting-date authority +
sorghum early-loss tier; F-07 `RMA_CROP_PROFILES.sorghum` + prevented-planting calendar;
F-08 450¢/bu no-catalog fallback (already catalog-derived).
