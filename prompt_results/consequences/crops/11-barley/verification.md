# Verification — barley (source-only)

No runtime behavior was re-probed. No tests, lint, typecheck, `lat check`, full check chains or live providers were run. No fixed-seed public-dispatcher probe was authorized. All claims below are static-source derivations.

## Source checks performed

- Read current `prompts/consequences/crops/11-barley.md` and `prompts/consequences/README.md`.
- Read `lat.md/` non-test docs (implementation map) plus root `README.md`/`CHANGELOG.md` at high level.
- Read `src/farmbench/catalog/data/crops/barley.json`; confirmed window, optimum, GDD, harvest dates, stubble/storage/straw flags.
- Grep-verified every cited `src/...#symbol` (exports plus at least one caller, or explicitly marked MISSING).

## Symbols verified (export + live caller)

`TOOL_REGISTRY`, `availableToolsForState`, `validateToolArgs`, `invokeTool`, `findCropDefinition`, `calibratedPlantingYieldFactor`, `CALIBRATED_PLANTING_WINDOWS`, `soilTemperatureGate`, `crustingEmergenceLossFraction`, `replantTriggered`, `replantEconomics`, `FINAL_PLANTING_VOID_FACTOR`, `FLOWERING_HEAT_RULES`, `floweringHeatYieldFactor`, `MULCH_BONUS_CROPS`, `createCropStand`, `advanceStandDayWithClimate`, `stageForStandGdd`, `barleyProteinPctFromNitrogen`, `maltingBarleyQuality`, `applyCropNutrientUptake`, `rotationPathogenPressure`, `yearsSinceCrop`, `diseaseInfectionPressure`, `donAdjustedMycotoxinRisk`, `germinationDecayPctPer30Days`, `grainGradeAfterStorageDays`, `advanceStoredCropQuality`, `harvestQualityOverlay`, `safeStorageMoisture`, `estimateDrying`, `grainNightShrinkLoss`, `advanceWetHoldingClocks`, `binSpoilageLossBu`, `binMixingSpoilageShare`, `siloHeatingRisk`, `harvestToInventory`, `drydownMoisture`, `moistureDiscountCents`, `GRADE_DISCOUNTS`, `settledLotPriceCents`, `buildSettlementTicket`, `CONTRACT_FALLBACK_FACTOR`, `contractSettlementMode`, `buildObservation`, `postLedgerEntry`, `computeNav`, `scoreFarmRun`, `assertStateInvariants`, `autoResumeDecision`, `runTick`, `harvestHorizonDaysForCrop`.

## Year-boundary / replay assertions (static)

- Day-365 rollover threads through `autoResumeDecision`; rotation pressure re-derives from persisted history.
- Downgraded malting lots and hot-bin states persist; no silent-heal call found.
- Duplicate completion/replay safety rests on guarded hooks in `crop-completion-harvest.ts`; not probed at runtime.

## Run identity

Seeds 1/2/3, standard ruleset, full observability, herd detail, baseline perturbation, standard difficulty, pragmatist stance, 365-day horizon (730-day for rotation/boundary claims). No probe hashes (none authorized).

## Unverified items (not claimed)

- Exact protein percentages and DON-risk scores for specific scenarios.
- Numerical germination-decay percentages at lot level.
- Dispatcher success paths and alert lead times.
