# Verification — barley

No runtime probe, no tests, no lint, no typecheck, no `lat check`, no full check chain, no live providers. Runtime behavior is NOT re-probed.

## Source checks performed

- Read prompt `prompts/consequences/crops/11-barley.md`, shared contract `prompts/consequences/README.md`, non-test `lat.md/*.md` map, root `README.md`/`CHANGELOG.md` orientation.
- Read `src/farmbench/catalog/data/crops/barley.json`; verified `CROP_IDS` includes `barley`.
- Grep-verified every cited `src/...#symbol`; helpers without live callers recorded as MISSING gaps.
- Traced `TOOL_REGISTRY` → `availableToolsForState` → `validateToolArgs` → `invokeTool` → handler → engine → `runTick` → `buildObservation` → recovery → `GRADE_DISCOUNTS`/`settledLotPriceCents`/ticket → `postLedgerEntry`/`computeNav` → `assertStateInvariants`.

## Symbols verified

`findCropDefinition`, `CROP_IDS`, `seedPopulationForCrop`, `SPECIALTY_PROGRAMME_TERMS`, `contaminationDowngrade`, `PLANTING_SLOPES`, `soilTemperatureGate`, `calibratedPlantingYieldFactor`, `FINAL_PLANTING_DAYS`, `finalPlantingCoverage`, `FINAL_PLANTING_VOID_FACTOR`, `crustingEmergenceLossFraction`, `replantTriggered`, `replantEconomics`, `floweringHeatYieldFactor`, `MULCH_BONUS_CROPS`, `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR`, `createCropStand`, `stageForStandGdd`, `advanceStandDayWithClimate`, `barleyProteinPctFromNitrogen`, `applyCropNutrientUptake`, `maltingBarleyQuality`, `MALTING_PROTEIN_BAND_PCT`, `MALTING_DON_REJECT_RISK_PCT`, `donAdjustedMycotoxinRisk`, `rotationPathogenPressure`, `advanceStoredCropQuality`, `grainGradeAfterStorageDays`, `harvestQualityOverlay`, `diseaseInfectionPressure`, `safeStorageMoisture`, `estimateDrying`, `mycotoxinRiskIndex`, `advanceWetHoldingClocks`, `binSpoilageLossBu`, `binMixingSpoilageShare`, `siloHeatingRisk`, `harvestToInventory`, `drydownMoisture`, `moistureDiscountCents`, `GRADE_DISCOUNTS`, `settledLotPriceCents`, `TOOL_REGISTRY`, `availableToolsForState`, `exportToolSchemas`, `validateToolArgs`, `invokeTool`, `runTick`, `buildObservation`, `postLedgerEntry`, `computeNav`, `forcedLiquidationNav`, `assertStateInvariants`.

## Year-boundary and replay assertions (source-derived)

- Day 365 rollover: failed stands, rotation pressure, straw/stubble truth, hot-bin state, malting-grade loss and receivables persist; stored quality never heals.
- Retry/replay: once-keys and invariant checks prevent double N, shrink, spoilage, grade, cash and NAV posts (barley-specific hook proof missing, recorded as finding).

## Seed, ruleset and identity

- Seeds 1, 2, 3; ruleset standard; observability full; herd detail; baseline perturbation; standard difficulty; pragmatist stance; 365-day horizon (730 days for rotation/year-boundary); `realism_v1` for zone/weather.
- No authorized dispatcher probe; no hashes to record.

## Unverified items

- Exact malting/feed price levels at `coop_contract`/`spot_elevator`/`feed_mill` (mechanics verified, price commitments not).
- Field/lot id dynamics from persisted state.
- Germination decay curve, DON lot-refusal thresholds, heading-spray efficacy — absent or generic seams listed as findings.
