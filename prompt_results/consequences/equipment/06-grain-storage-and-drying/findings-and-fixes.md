# Findings and fixes

Ranked Critical, then High, Medium, Low for consequence audit — grain storage and drying. Source-only; every finding needs exact file/symbol fix and positive/negative regressions.

## Critical

None verified as Critical (no state corruption, harness crash, money mint, or core-loop blocker found in the traced seams).

## Medium

### F-06-01 — Medium

Finding: Pest pressure is bounded multipliers only; no rodent/insect population with Night spread.

Exact file/symbol: ``src/farmbench/engine/storage-logistics.ts#binPrepSpoilageMultiplier` + `BIN_PREP_MULTIPLIER_BAITED` (no population state)`.

Fix: Add bounded pest-pressure state with Night spread, paid bait/clean recovery, buyer refusal for contaminated lots.

Positive regression: P:bait/clean → baseline multipliers, no refusal.

Negative regression: N:skip bait/clean → pest persistence + refusal

## Resolved since prior audit

- F-06-01 dust explosion: **RESOLVED** `src/farmbench/engine/infrastructure-assets.ts#applyStorageExplosion` with `STRUCTURE_DAMAGE_EVENT_IDS` fire/dust path, called from Night tail (`advanceInfrastructureNight`-family at line ~3181) with bounded lot/structure/worker/liability loss, cleanup cost and history.
- F-06-02 entry binding: **RESOLVED** `src/farmbench/engine/infrastructure-assets.ts#authorizeStorageEntry` + `src/farmbench/engine/drying.ts#binEntryAllowed` enforced before confined-space work; refusal with incident/availability effect (human-entry vs produce-intake distinction preserved).
- F-06-03 dryer derate: **RESOLVED** `src/farmbench/engine/infrastructure-assets.ts#dryerServiceAdjustedBatch` + `#serviceDryer` cap `acceptedBu` by service state; overflow stays wet with no phantom drying, commercial fee path intact.
- F-06-04 spill cleanup: **RESOLVED (partial; pest depth remains)** `src/farmbench/engine/infrastructure-assets.ts#cleanStorageStructure` provides paid containment/cleanup with cost posting and history; rodent/insect population dynamics remain bounded multipliers — kept as Medium F-06-01.
- F-06-05 heat ceiling: **RESOLVED** `src/farmbench/engine/drying.ts#heatDamageShare` + `#effectiveDryingAirTempC` + `#MAX_DRYING_AIR_TEMP_C` (60 C) enforce state-derived air temperature on the tool path with bounded haircut.

## Verified as current (not findings)

- `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR`, `MAX_DRYER_BUSHELS_PER_CALL`, `planDryerBatch`, `dryingCostCents`, `safeStorageMoisture`, `clearWetClockIfDry`, `wetBinSpoilageBu`, `dryGrainLot`, `aerateGrainLot`, `heatDamageShare`, `effectiveDryingAirTempC`, `MAX_DRYING_AIR_TEMP_C`, `commercialDryingFeeCents` verified with live callers.
- `advanceWetHoldingClocks`, `siloHeatingRisk`, `siloHeatingLossBu`, `binMixingDecision`, `binMixingSpoilageShare`, `BIN_MOISTURE_SPREAD_LIMIT_PCT`, `mycotoxinRiskIndex`, `effectiveGradeForLot` verified with live callers.
- `BIN_PREP_FRESH_DAYS`, `binPrepSpoilageMultiplier`, `binPrepStampMatchesYear`, `FAILED_BIN_SPOILAGE_STEP`, `failedStorageSpoilageFactor`, `applyStructureWeatherDamage`, `protectAssetsFromFlood`, `inspectInfrastructureAsset`, `repairInfrastructureAsset`, `advanceInfrastructureNight` verified with live callers.
- `applyStorageExplosion`, `applyStorageCombustionNight`, `authorizeStorageEntry`, `cleanStorageStructure`, `dryerServiceAdjustedBatch`, `serviceDryer`, `coStoredContagionUplift`, `CO_STORAGE_CONTAGION_SHARE`, `CO_STORAGE_ISOLATION_COST_CENTS` verified with live callers.
- `assertLotSaleable`, `elevatorMoistureDisposition`, `settlementGradeAfterStorage`, `settledLotPriceCents`, `resaleValueAtCondition`, `postLedgerEntry`, `computeNav`, `scoreFarmRun`, `assertStateInvariants` verified with live callers.
