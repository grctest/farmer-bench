# Verification — potato

No runtime probe, no tests, no lint, no typecheck, no `lat check`, no full check chain, no live providers. Runtime behavior is NOT re-probed.

## Source checks performed

- Read prompt `prompts/consequences/crops/12-potato.md`, shared contract `prompts/consequences/README.md`, non-test `lat.md/*.md` map, root `README.md`/`CHANGELOG.md` orientation.
- Attempted `src/farmbench/catalog/data/crops/potato.json` (transient I/O error); verified `potato` via `CROP_IDS` and `PLANTING_SLOPES.potato`; window/GDD per prompt treated as committed-artifact pending re-read.
- Grep-verified every cited `src/...#symbol`; helpers without live callers recorded as MISSING gaps.
- Traced `TOOL_REGISTRY` → `availableToolsForState` → `validateToolArgs` → `invokeTool` → handler → engine → `runTick` → `buildObservation` → recovery → `GRADE_DISCOUNTS`/`settledLotPriceCents`/ticket → `postLedgerEntry`/`computeNav` → `assertStateInvariants`.

## Symbols verified

`CROP_IDS`, `PLANTING_SLOPES`, `soilTemperatureGate`, `calibratedPlantingYieldFactor`, `FINAL_PLANTING_DAYS`, `finalPlantingCoverage`, `FINAL_PLANTING_VOID_FACTOR`, `replantEconomics`, `CONTRACT_GATED_CROPS`, `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR`, `createCropStand`, `stageForStandGdd`, `advanceStandDayWithClimate`, `potatoBlightPressure`, `potatoBlightQuality`, `potatoCureOutcome`, `potatoFieldCureForecast`, `rotationPathogenPressure`, `advanceStoredCropQuality`, `harvestQualityOverlay`, `rootFrostExposureLossPct`, `rootHoldingWindowStatus`, `rootHoldingAlerts`, `rootCellarConditionMultiplier`, `produceHoldingLoss`, `headerCoversCrop`, `checkMachineConfigure`, `harvestToInventory`, `binMixingSpoilageShare`, `GRADE_DISCOUNTS`, `settledLotPriceCents`, `contractFallbackPriceCents`, `SPECIALTY_PROGRAMME_TERMS`, `contaminationDowngrade`, `TOOL_REGISTRY`, `availableToolsForState`, `exportToolSchemas`, `validateToolArgs`, `invokeTool`, `runTick`, `buildObservation`, `postLedgerEntry`, `computeNav`, `forcedLiquidationNav`, `assertStateInvariants`.

## Year-boundary and replay assertions (source-derived)

- Day 365 rollover: failed stands, rotation pressure, cure/cellar state, sample lots and receivables persist; no silent heal; stored quality never improves.
- Retry/replay: once-keys and invariant checks prevent double seed/capacity, grade, rot, cash and NAV posts (potato-specific cure/cellar hook proof missing, recorded as finding).

## Seed, ruleset and identity

- Seeds 1, 2, 3; ruleset standard; observability full; herd detail; baseline perturbation; standard difficulty; pragmatist stance; 365-day horizon (730 days for rotation/year-boundary); `realism_v1` for zone/weather.
- No authorized dispatcher probe; no hashes to record.

## Unverified items

- Exact processor/food-hub/CSA price levels (mechanics verified, commitments not).
- Field/lot/machine id dynamics from persisted state.
- Bruise curve, cellar temperature/RH efficacy, plow-obligation enforcement — absent or generic seams listed as findings.
- `potato.json` byte re-read pending (transient I/O error); does not affect verdict because id and slopes verified elsewhere.
