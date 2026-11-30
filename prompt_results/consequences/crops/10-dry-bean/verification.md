# Verification — dry bean (source-only)

No runtime behavior was re-probed. No tests, lint, typecheck, `lat check`, full check chains or live providers were run. No fixed-seed public-dispatcher probe was authorized. All claims below are static-source derivations.

## Source checks performed

- Read current `prompts/consequences/crops/10-dry-bean.md` and `prompts/consequences/README.md`.
- Read `lat.md/` non-test docs (implementation map) plus root `README.md`/`CHANGELOG.md` at high level.
- Read `src/farmbench/catalog/data/crops/dry_bean.json`; confirmed window, optimum, GDD, harvest dates, `storage_sensitive` flag.
- Grep-verified every cited `src/...#symbol` (exports plus at least one caller, or explicitly marked MISSING).

## Symbols verified (export + live caller)

`TOOL_REGISTRY`, `availableToolsForState`, `validateToolArgs`, `invokeTool`, `findCropDefinition`, `calibratedPlantingYieldFactor`, `CALIBRATED_PLANTING_WINDOWS`, `soilTemperatureGate`, `crustingEmergenceLossFraction`, `replantTriggered`, `replantEconomics`, `FINAL_PLANTING_VOID_FACTOR`, `createCropStand`, `advanceStandDayWithClimate`, `stageForStandGdd`, `dryBeanPodShatterLb`, `DRY_BEAN_SHATTER_DEADLINE_DAY`, `sclerotiniaTimingGrade`, `sclerotiniaDiseasePressure`, `rotationPathogenPressure`, `yearsSinceCrop`, `donAdjustedMycotoxinRisk`, `mycotoxinRiskIndex`, `safeStorageMoisture`, `estimateDrying`, `planDryerBatch`, `maxDryingAirTempCForCrop`, `DRY_BEAN_MAX_DRYING_AIR_TEMP_C`, `cropHeatDamageShare`, `clampDryBeanHeatRecovery`, `grainNightShrinkLoss`, `advanceWetHoldingClocks`, `binSpoilageLossBu`, `binMixingSpoilageShare`, `siloHeatingRisk`, `advanceStoredCropQuality`, `grainGradeAfterStorageDays`, `harvestQualityOverlay`, `harvestToInventory`, `drydownMoisture`, `moistureDiscountCents`, `GRADE_DISCOUNTS`, `settledLotPriceCents`, `buildSettlementTicket`, `CONTRACT_FALLBACK_FACTOR`, `contractSettlementMode`, `contaminationDowngrade`, `buildObservation`, `postLedgerEntry`, `computeNav`, `scoreFarmRun`, `assertStateInvariants`, `autoResumeDecision`, `runTick`, `harvestHorizonDaysForCrop`.

## Year-boundary / replay assertions (static)

- Day-365 rollover threads through `autoResumeDecision`; rotation pressure via `yearsSinceCrop`/`rotationPathogenPressure` re-derives from persisted history.
- Hot-bin clocks and sample grades persist on lots; no silent-heal call found.
- Duplicate completion/replay safety rests on guarded hooks in `crop-completion-harvest.ts`; not probed at runtime.

## Run identity

Seeds 1/2/3, standard ruleset, full observability, herd detail, baseline perturbation, standard difficulty, pragmatist stance, 365-day horizon (730-day for rotation/boundary claims). No probe hashes (none authorized).

## Unverified items (not claimed)

- Exact 22% gate arithmetic and splits/FM dock percentages.
- Numerical shatter pounds and DON-risk scores for specific scenarios.
- Dispatcher success paths and alert lead times.
