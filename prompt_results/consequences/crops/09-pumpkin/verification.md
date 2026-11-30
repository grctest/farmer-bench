# Verification — pumpkin (source-only)

No runtime behavior was re-probed. No tests, lint, typecheck, `lat check`, full check chains or live providers were run. No fixed-seed public-dispatcher probe was authorized. All claims below are static-source derivations.

## Source checks performed

- Read current `prompts/consequences/crops/09-pumpkin.md` and `prompts/consequences/README.md`.
- Read `lat.md/` non-test docs (implementation map) plus root `README.md`/`CHANGELOG.md` at high level.
- Read `src/farmbench/catalog/data/crops/pumpkin.json`; confirmed window, optimum, GDD, hand-pick dates, `pollination_dependent` flag.
- Grep-verified every cited `src/...#symbol` (exports plus at least one caller, or explicitly marked MISSING).

## Symbols verified (export + live caller)

`TOOL_REGISTRY`, `availableToolsForState`, `validateToolArgs`, `invokeTool`, `findCropDefinition`, `calibratedPlantingYieldFactor`, `CALIBRATED_PLANTING_WINDOWS`, `soilTemperatureGate`, `crustingEmergenceLossFraction`, `replantTriggered`, `replantEconomics`, `FINAL_PLANTING_VOID_FACTOR`, `finalPlantingCoverage`, `createCropStand`, `advanceStandDayWithClimate`, `stageForStandGdd`, `pumpkinFrostInjuryPct`, `pumpkinFrostGradeCeiling`, `produceHoldingProfileForCrop`, `produceHoldingLoss`, `advanceStoredCropQuality`, `harvestQualityOverlay`, `rotationPathogenPressure`, `harvestToInventory`, `moistureDiscountCents`, `postharvestProduceGrade`, `GRADE_DISCOUNTS`, `settledLotPriceCents`, `buildSettlementTicket`, `CONTRACT_GATED_CROPS`, `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR`, `contaminationDowngrade`, `traceabilityComplete`, `buildObservation`, `postLedgerEntry`, `computeNav`, `forcedLiquidationNav`, `scoreFarmRun`, `assertStateInvariants`, `autoResumeDecision`, `runTick`, `harvestHorizonDaysForCrop`, `binMixingSpoilageShare`, `siloHeatingRisk`.

## Year-boundary / replay assertions (static)

- Day-365 rollover threads through `autoResumeDecision`; no silent-stand-wipe call was found.
- Stored lots persist via storage state; `advanceStoredCropQuality` rewrites persisted lots.
- Receivables (`buildSettlementTicket`) and ledger entries persist; `computeNav` re-reads them.
- Duplicate completion/replay safety rests on guarded completion hooks in `crop-completion-harvest.ts` and invariant assertions; not probed at runtime.

## Run identity

Seeds 1/2/3, standard ruleset, full observability, herd detail, baseline perturbation, standard difficulty, pragmatist stance, 365-day horizon (730-day for boundary claims). No probe hashes (none authorized).

## Unverified items (not claimed)

- Exact alert text/thresholds and `enablingTool` resolution strings.
- Numerical frost-injury percentages for specific scenarios.
- Dispatcher success paths (source derivation cannot prove runtime success).
- Multi-year compounding magnitudes.
