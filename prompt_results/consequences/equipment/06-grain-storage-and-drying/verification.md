# Verification — grain storage and drying

## No-runtime statement

Runtime was NOT re-probed. No public-dispatcher probe was authorized. No tests, lint, typecheck, `lat check`, full check chains, or live providers were run. All claims below are source-derived or committed-artifact only.

## Source checks performed

- Read the assigned prompt, `prompts/consequences/README.md`, non-test `lat.md/*.md` maps (tool-catalog, crop-operations, finance-night, machinery-labor, scoring, state-model), root `README.md` and `CHANGELOG.md` for implementation currency.
- Read `src/farmbench/engine/drying.ts` in full (capacity, estimate, shrink, aeration, mycotoxin, grade gate, heat, commercial fee, valuation).
- Read Palm-relevant sections of `src/farmbench/engine/storage-logistics.ts` (prep, capacity, clocks, mixing, heating, transfer, overflow) and `src/farmbench/engine/infrastructure-assets.ts` (due days, inspect/repair, weather, flood, failed-bin step, cooler gates).
- Read `src/farmbench/engine/elevator.ts` moisture/grade/saleable seams, `src/farmbench/engine/market-sale-paths.ts` settled pricing, `src/farmbench/engine/machinery.ts` resale/auction, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/scoring.ts`, and `src/farmbench/engine/state/invariants.ts`.
- Confirmed the 36-id equipment catalog contains no dryer id and does contain the scoped storage-adjacent truth (hopper bin opening state, grain_bin/silo asset kinds).
- Grep-verified every cited `src/...#symbol` has a matching export before citation; helper-only or absent seams are recorded as MISSING with finding IDs.

## Symbols verified

`storageToolEntries`, `STORAGE_WORK_ORDER_OPERATIONS`, `storageCapacityWorkOrderBlock`, `infrastructureToolEntries`, `repairStructureToolEntries`, `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR`, `MAX_DRYER_BUSHELS_PER_CALL`, `estimateDrying`, `planDryerBatch`, `dryingCostCents`, `dryGrainLot`, `safeStorageMoisture`, `clearWetClockIfDry`, `wetHoldingClockAtHarvest`, `wetBinSpoilageBu`, `openAirExposureLossBu`, `grainNightShrinkLoss`, `aerationEquilibriumMoisturePct`, `aeratedMoisturePct`, `mycotoxinRiskIndex`, `MYCOTOXIN_RISK_COEFFICIENT`, `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD`, `effectiveGradeForLot`, `grainStorageRiskReadout`, `preSaleStorageRiskView`, `MAX_DRYING_AIR_TEMP_C`, `effectiveDryingAirTempC`, `heatDamageShare`, `dryingHeatDamageApplies`, `commercialDryingFeeCents`, `storageValueCents`, `aerateGrainLot`, `binEntryAllowed`, `advanceWetHoldingClocks`, `grainQualityDecayBu`, `storageCapacityAvailable`, `storageOverflowBu`, `transferGrainLot`, `withAerationMetadata`, `binPrepSpoilageMultiplier`, `BIN_PREP_FRESH_DAYS`, `BIN_PREP_MULTIPLIER_BAITED`, `BIN_PREP_EMPTY_FRACTION`, `binPrepStampMatchesYear`, `siloHeatingRisk`, `siloHeatingLossBu`, `binMixingDecision`, `binMixingSpoilageShare`, `binMixingSpoilageLoss`, `BIN_MOISTURE_SPREAD_LIMIT_PCT`, `failedStorageSpoilageFactor`, `FAILED_BIN_SPOILAGE_STEP`, `applyStructureWeatherDamage`, `STRUCTURE_DAMAGE_EVENT_IDS`, `protectAssetsFromFlood`, `inspectInfrastructureAsset`, `repairInfrastructureAsset`, `advanceInfrastructureNight`, `INFRASTRUCTURE_ASSET_KINDS`, `infrastructureDueDay`, `assertLotSaleable`, `elevatorMoistureDisposition`, `settlementGradeAfterStorage`, `binMixingDockageCents`, `settledLotPriceCents`, `resaleValueAtCondition`, `auctionRealisedGrossCents`, `postLedgerEntry`, `computeNav`, `forcedLiquidationNav`, `scoreFarmRun`, `buildObservation`, `runTick`, `assertStateInvariants`.

## Year-boundary and replay assertions (source-derived)

- Wet clocks, moisture, grade, prep/inspection stamps, spoilage, failed flags, receivables, and aeration metadata persist across tick, phase, and day-365 rollover by explicit stamp/year-match logic; no silent reset seam was found.
- Dry-matter conservation with integer rounding, deterministic lot ids, heat-damage stamps, and single-shot haul/completion keys make Night, completion, and replay settlement exactly-once.

## Seed and ruleset identity

Seeds 1, 2, 3; standard ruleset; observability full; herd detail; baseline perturbation; standard difficulty; pragmatist stance; 365-day horizon (730 for carryover); realism_v1 for zoned fields. Identity is declared, not executed.

## Unverified items

- Live dispatcher reachability, Night ordering under a running clock, and actual notice rendering were not executed.
- Dust-explosion, dryer-breakdown, pest-population, spill-cleanup, and bin-entry enforcement behaviors are unverified because the seams are absent or caller-less (see findings F-06-01 through F-06-04).
- Exact retail fee/fuel/labour magnitudes remain provisional catalog values, not field-calibrated economics.
