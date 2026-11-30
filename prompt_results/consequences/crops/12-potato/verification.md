# Verification — potato (source-only)

No runtime behavior was re-probed. No tests, lint, typecheck, `lat check`, full check chains or live providers were run. No fixed-seed public-dispatcher probe was authorized. All claims below are static-source derivations.

## Source checks performed

- Read current `prompts/consequences/crops/12-potato.md` and `prompts/consequences/README.md`.
- Read `lat.md/` non-test docs (implementation map) plus root `README.md`/`CHANGELOG.md` at high level.
- Read `src/farmbench/catalog/data/crops/potato.json` and `src/farmbench/catalog/data/equipment.json`; confirmed window, optimum, GDD, harvest dates, scoped planter/harvester ids.
- Grep-verified every cited `src/...#symbol` (exports plus at least one caller, or explicitly marked MISSING).

## Symbols verified (export + live caller)

`TOOL_REGISTRY`, `availableToolsForState`, `validateToolArgs`, `invokeTool`, `findCropDefinition`, `calibratedPlantingYieldFactor`, `CALIBRATED_PLANTING_WINDOWS`, `soilTemperatureGate`, `crustingEmergenceLossFraction`, `replantTriggered`, `replantEconomics`, `FINAL_PLANTING_VOID_FACTOR`, `CONTRACT_GATED_CROPS`, `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR`, `createCropStand`, `advanceStandDayWithClimate`, `stageForStandGdd`, `potatoBlightPressure`, `solanaceousSuccessorPressure`, `potatoCureOutcome`, `potatoFieldCureForecast`, `rootHoldingDays`, `rootCellarConditionMultiplier`, `rootFrostExposureLossPct`, `rotationPathogenPressure`, `yearsSinceCrop`, `advanceStoredCropQuality`, `harvestQualityOverlay`, `headerCoversCrop`, `checkMachineConfigure`, `harvestToInventory`, `drydownMoisture`, `moistureDiscountCents`, `postharvestProduceGrade`, `GRADE_DISCOUNTS`, `settledLotPriceCents`, `buildSettlementTicket`, `contaminationDowngrade`, `traceabilityComplete`, `binMixingSpoilageShare`, `siloHeatingRisk`, `buildObservation`, `postLedgerEntry`, `computeNav`, `scoreFarmRun`, `assertStateInvariants`, `autoResumeDecision`, `runTick`, `harvestHorizonDaysForCrop`.

## Year-boundary / replay assertions (static)

- Day-365 rollover threads through `autoResumeDecision`; rotation pressure re-derives from persisted history.
- Cure/cellar state and sample lots persist; no silent-heal call found (plow mandate separately a gap).
- Duplicate completion/replay safety rests on guarded hooks in `crop-completion-harvest.ts`; not probed at runtime.

## Run identity

Seeds 1/2/3, standard ruleset, full observability, herd detail, baseline perturbation, standard difficulty, pragmatist stance, 365-day horizon (730-day for rotation/boundary claims). No probe hashes (none authorized).

## Unverified items (not claimed)

- Exact blight-pressure values and cure-ladder percentages for specific scenarios.
- Numerical per-30-day storability decay for specific lots.
- Dispatcher success paths and alert lead times.
