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

## Enhancement pass

Re-verified in this pass (source-verified, no runtime probe):

- `infrastructure-assets.ts:2009-2093` (`authorizeStorageEntry`), `:2103`
  (`cleanStorageStructure`), `:2399-2505` (`dryerServiceAdjustedBatch`),
  `:2514-2560` (`serviceDryer`), `:3281` (`applyStorageExplosion` Night caller).
- `bin-entry.ts:173-253`: `performBinEntry` calls `binEntryAllowed` directly.
- `storage.ts:849-858` (`DRYER_BROKEN` / `repair_dryer`), `:897-950` (registry
  heat authority then `dryGrainLot` without `dryingTempC`), `:998-999` and
  `:1101-1102` (dryer-only fuel cost), `:994`/`:1097` (`refuel_generator`).
- `drying.ts:450-603` (dry-bean heat seam keyed on `dryingTempC`),
  `:1437` (`binEntryAllowed`), `:1494-1502` (`effectiveDryingAirTempC`).
- `infrastructure.ts:699-779`: `refuel_generator` raises
  `power.generatorFuelL` only.
- `scenario.ts:119-168`: opening structures have no dryer.
- `state/types.ts:443-444, 531-539`: `dryer` is optional; no constructor exists
  in `src/` (grep `DryerAssetState|buyDryer|acquireDryer|withDryerDisposed`),
  only reads plus `serviceDryer` and the resale/auction/disposal helpers
  (`machinery.ts:1935, 1953, 1964`); unit tests construct it directly.

Could not re-verify: economic magnitudes and second-season behaviour without a
run; no dispatcher probe is authorized.

Queries used: `cleanStorageStructure|serviceDryer|dryerServiceAdjustedBatch|authorizeStorageEntry`,
`repair_dryer|DRYER_BROKEN`, `fuelCostCents|dryerFuelCostCents`,
`performBinEntry|binEntryAllowed`, `dryGrainLot|heatDamageApplied|dryingTempC`,
`DryerAssetState|buyDryer|acquireDryer|disposeDryer|purchaseDryer`,
`refuel_generator`, `applyStorageExplosion|storageDustStatus`.

Evidence-class summary: all enhancement claims source-verified; runtime not
re-probed (seed 42, standard ruleset, "standard diversified farm", 365 days as
recorded in the report).
