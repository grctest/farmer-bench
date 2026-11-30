# Verification — dry bean

No runtime probe, no tests, no lint, no typecheck, no `lat check`, no full check chain, no live providers. Runtime behavior is NOT re-probed.

## Source checks performed

- Read prompt `prompts/consequences/crops/10-dry-bean.md`, shared contract `prompts/consequences/README.md`, non-test `lat.md/*.md` map, root `README.md`/`CHANGELOG.md` orientation.
- Read `src/farmbench/catalog/data/crops/dry_bean.json` (window, GDD, flags); verified `CROP_IDS` includes `dry_bean`.
- Grep-verified every cited `src/...#symbol` before citing; helpers without live callers recorded as MISSING gaps, not passes.
- Traced `TOOL_REGISTRY` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine → `runTick` → `buildObservation` → recovery → `GRADE_DISCOUNTS`/`settledLotPriceCents`/ticket → `postLedgerEntry`/`computeNav` → `assertStateInvariants`.

## Symbols verified

`findCropDefinition`, `CROP_IDS`, `seedPopulationForCrop`, `SPECIALTY_PROGRAMME_TERMS`, `contaminationDowngrade`, `PLANTING_SLOPES`, `soilTemperatureGate`, `calibratedPlantingYieldFactor`, `FINAL_PLANTING_DAYS`, `finalPlantingCoverage`, `FINAL_PLANTING_VOID_FACTOR`, `crustingEmergenceLossFraction`, `replantTriggered`, `replantEconomics`, `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR`, `createCropStand`, `stageForStandGdd`, `advanceStandDayWithClimate`, `rotationPathogenPressure`, `advanceStoredCropQuality`, `grainGradeAfterStorageDays`, `harvestQualityOverlay`, `diseaseInfectionPressure`, `safeStorageMoisture`, `estimateDrying`, `planDryerBatch`, `grainNightShrinkLoss`, `mycotoxinRiskIndex`, `advanceWetHoldingClocks`, `binSpoilageLossBu`, `binMixingSpoilageShare`, `siloHeatingRisk`, `harvestToInventory`, `drydownMoisture`, `moistureDiscountCents`, `GRADE_DISCOUNTS`, `settledLotPriceCents`, `TOOL_REGISTRY`, `availableToolsForState`, `exportToolSchemas`, `validateToolArgs`, `invokeTool`, `runTick`, `buildObservation`, `postLedgerEntry`, `computeNav`, `forcedLiquidationNav`, `scoreFarmRun`, `assertStateInvariants`.

## Year-boundary and replay assertions (source-derived)

- Day 365/year rollover: rotation pressure (history), hot-bin moisture/hours, sample grade (`effectiveGradeForLot`), shrink/spoilage removals and receivables persist; `advanceStoredCropQuality` never heals.
- Duplicate scheduler completion / reflection retry / replay: ledger once-keys and invariant assertion prevent double moisture, shrink, spoilage, cash and NAV posts (bean-specific hook coverage missing, recorded in findings).

## Seed, ruleset and identity

- Seeds 1, 2, 3; ruleset standard; observability full; herd detail; baseline perturbation; standard difficulty; pragmatist stance; 365-day horizon (730 days for rotation/year-boundary); `realism_v1` for zone/weather.
- No authorized dispatcher probe; no hashes to record.

## Unverified items

- Exact buyer price levels for `spot_elevator`/`coop_contract`/`food_hub` bean lots (source gives mechanics, not price commitments).
- Field-id/lot-id dynamics (must come from persisted state at runtime).
- 35 C bean dryer physics, 22% bean severe-gate pricing, Sclerotinia fungicide efficacy — absent seams, listed as findings.
