# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/`
tree. No runtime probe was run; evidence class is `source-verified` for every
row below. Occurrence counts are identifier occurrences across `src/**/*.ts`.

## Prompt-cited source anchors

| Anchor | File | Symbol | Exported | Occurrences |
|---|---|---|---|---|
| `src/farmbench/engine/drying.ts#estimateDrying` | yes | yes | yes | 9 |
| `src/farmbench/engine/drying.ts#safeStorageMoisture` | yes | yes | yes | 12 |
| `src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct` | yes | yes | yes | 12 |
| `src/farmbench/engine/drying.ts#heatDamageShare` | yes | yes | yes | 41 |
| `src/farmbench/engine/drying.ts#mycotoxinRiskIndex` | yes | yes | yes | 51 |
| `src/farmbench/engine/drying.ts#binEntryAllowed` | yes | yes | yes | 10 |
| `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` | yes | yes | yes | 3 |
| `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` | yes | yes | yes | 18 |
| `src/farmbench/engine/storage-logistics.ts#binPrepSpoilageMultiplier` | yes | yes | yes | 4 |
| `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` | yes | yes | yes | 5 |
| `src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays` | yes | yes | yes | 5 |
| `src/farmbench/tools/registry/storage.ts#storageToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` | yes | yes | yes | 5 |
| `src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries` | yes | yes | yes | 1 |
| `src/farmbench/engine/machinery.ts#resaleValueAtCondition` | yes | yes | yes | 9 |
| `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` | yes | yes | yes | 6 |
| `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage` | yes | yes | yes | 4 |
| `src/farmbench/engine/infrastructure-assets.ts#protectAssetsFromFlood` | yes | yes | yes | 3 |
| `src/farmbench/engine/scenario.ts#STRUCTURES` | yes | yes | **no** | 3 |
| `src/farmbench/engine/state/storage-state.ts#StructureState` | yes | yes | yes | 45 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 8 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 30 |
| `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` | yes | yes | yes | 3 |
| `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` | yes | yes | yes | 7 |
| `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` | yes | yes | **no** | 9 |
| `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C` | yes | yes | yes | 17 |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | 7 |
| `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` | yes | yes | **no** | 2 |

Non-exported symbols are local consts/functions referenced inside their module
(`STRUCTURES` feeds `buildStartingState`; `lay_up_machine` is a tool entry
object; `applyMachineOdometer` is called by `createMachinerySystem`). None is a
missing symbol.

## Dryer-specific caller checks (production vs test)

| Symbol | File | Production callers | Note |
|---|---|---|---|
| `estimateDrying` | engine/drying.ts | yes | `dryGrainLot`, `estimateStorage`, `observe-views-slices` |
| `planDryerBatch` | engine/drying.ts | yes | `dryBatch`, `autoGrainDrying`, `dryerServiceAdjustedBatch` |
| `dryerBatchFuelGallons` | engine/drying.ts | yes | `estimateDrying`, `autoGrainDrying` |
| `heatDamageShare` | engine/drying.ts | yes | `planDryerBatch` path and `dryingHeatShare` |
| `setDryingAirTempC` | engine/drying.ts | yes | `manage_storage action=set_drying_temp` |
| `effectiveDryingAirTempC` | engine/drying.ts | yes | `dryBatch`, `autoGrainDrying` |
| `serviceDryer` | engine/infrastructure-assets.ts | **none** | test-only; no tool action |
| `dryerServiceAdjustedBatch` | engine/infrastructure-assets.ts | **none** | test-only; overflow/commercial fee not exposed |
| `dryerResaleValueCents` | engine/machinery.ts | **none** | test-only |
| `dryerAuctionSettlement` | engine/machinery.ts | **none** | test-only; no disposal tool |
| `withDryerDisposed` | engine/machinery.ts | **none** | test-only |
| `grain_dryer_controller` | engine/automation-profiles.ts | yes | profile, buy path, Night effect |

## Files cited

All of the above `src/farmbench/...` files exist. Additional files verified:

- `src/farmbench/engine/crop-completion-harvest.ts` (wet clock stamp)
- `src/farmbench/engine/market-system.ts` (wet clock advance, commercial fee)
- `src/farmbench/engine/automation-effects.ts` (`autoGrainDrying`)
- `src/farmbench/engine/automation-assets.ts` (`buyAutomationAsset`)
- `src/farmbench/engine/state/types.ts` (`DryerAssetState`)
- `src/farmbench/engine/state/invariants-extra.ts` (`assertDryerAssetState`)
- `src/farmbench/tools/registry/structures.ts` (`sell_structure`, `build_structure`)
- `src/farmbench/tools/registry/operations.ts` (`buy_automation`)
- `src/farmbench/tools/registry/observability.ts` (`get_storage_status`)

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/crop-operations.md#Hauling and storage` | yes (line 27) |
| `lat.md/crops.md#Crop quality and rotation memory` | yes (line 104) |
| `lat.md/finance.md` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/machinery-labor.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/scheduler.md#Capital automation` | yes (line 90) |
| `lat.md/weather.md` | yes |
| `lat.md/land-water.md#Farm utilities` | yes (line 77) |

## Summary

- Anchors checked: 31, missing: 0, unexported: 3 (local symbols, present).
- Zero-production-caller dryer helpers: 5 (`serviceDryer`,
  `dryerServiceAdjustedBatch`, `dryerResaleValueCents`, `dryerAuctionSettlement`,
  `withDryerDisposed`).
- lat.md references unresolved: 0.
- Runtime probes: 0.
