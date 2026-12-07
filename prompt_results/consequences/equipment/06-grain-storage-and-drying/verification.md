# Verification

## Run identity

seed 42, ruleset `standard`, "standard diversified farm", 365 days, observability full, livestock detail herd, perturbation baseline, difficulty standard, stance pragmatist. **Runtime not re-probed**; no dispatcher probe authorized.

## What was verified (source-verified)

- Read `engine/drying.ts` (1,839 lines), `engine/storage-logistics.ts` (1,300), `engine/market-system.ts:380-659`, `engine/infrastructure-assets.ts` (storage sections), `tools/registry/storage.ts` (2,744), `tools/registry/infrastructure.ts`, `tools/registry/machinery-repair.ts`, `engine/elevator.ts`, `engine/scoring.ts`, `engine/scenario.ts:119-226`.
- Night caller chain: `advanceWetHoldingClocks` → `grainNightShrinkLoss` → `siloHeatingLossBu` → `settlementGradeAfterStorage` → `applyCoStoredRiskIndexesNight` → loss postings (`engine/market-system.ts:415-649`).
- Night tail: `applyStorageExplosion` → `applyStorageCombustionNight` → `advanceStoragePestsNight` (`engine/infrastructure-assets.ts:3277-3291`).

## What could not be verified

- No run was executed; the 365-day terminal state and second-season repeatability are source-derived only.
- No dispatcher probe; tool reachability is inferred from registry entries, not observed.
- Economic magnitudes (fuel, fees, losses) are read from constants/formulas, not realized.

## Queries used (grep patterns)

- `grainNightShrinkLoss|advanceWetHoldingClocks|advanceStoragePestsNight|applyCoStoredRiskIndexesNight|advanceStoredCropQuality|failedStorageSpoilageFactor|applyStorageCombustionNight|applyStorageExplosion`
- `authorizeStorageEntry|serviceDryer|dryerServiceAdjustedBatch|cleanStorageStructure|performBinEntry|binEntryAllowed`
- `clean_storage|service_dryer|dryer_service|authorize_storage_entry|repair_dryer`

## Evidence-class summary

source-verified: all matrix rows. runtime-probed: none. historical: none relied upon.
