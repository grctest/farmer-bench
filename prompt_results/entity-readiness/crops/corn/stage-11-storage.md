# Stage 11 — Storage: ideal conditions, rot by condition, spoilage-to-price

**Outcome:** fully functional (source-verified).

## Evidence matrix

| Check | Evidence class | Source symbol / path | Status |
|---|---|---|---|
| Grain-handling profile corn: safe storage 13–15%, typical 20–28%, ideal 15–20%, severe 22%, 56 lb/bu | source-verified | `catalog/data/grain-handling.json`; `catalog/grain-handling.ts` | pass |
| `manage_storage` actions (prep_bin, bait, clean_bin, enter_bin, dry_batch, aerate, move, set_drying_temp, refuel_dryer, bin_prep_status) | source-verified | `tools/registry/storage.ts#storageToolEntries` | pass |
| Bin prep multipliers 0.6 prepped / 0.45 baited, 180-day prep validity | source-verified | `engine/storage-logistics.ts#BIN_PREP_MULTIPLIER_PREPPED`, `#BIN_PREP_MULTIPLIER_BAITED`; `engine/drying.ts` | pass |
| Moisture mixing >2 points penalised/stamped | source-verified | `engine/storage-logistics.ts#binMixingDecision`, `#binMixingSpoilageShare`; `tools/registry/storage.ts` | pass |
| Wet holding clock | source-verified | `engine/storage-logistics.ts#advanceWetHoldingClocks`; `engine/market-system.ts` | pass |
| `grainNightShrinkLoss` and `binSpoilageLossBu` remove bushels at Night | source-verified | `engine/drying.ts#grainNightShrinkLoss`, `#binSpoilageLossBu`; `engine/market-system.ts` | pass |
| `siloHeatingRisk` and mycotoxin risk index; sample grade at ≥50 | source-verified | `engine/drying.ts#siloHeatingRisk`, `#mycotoxinRiskIndex`, `#SAMPLE_GRADE_MYCOTOXIN_THRESHOLD`, `#effectiveGradeForLot` | pass |
| `advanceStoredCropQuality` and `grainGradeAfterStorageDays` at Night | source-verified | `engine/crop-quality.ts#advanceStoredCropQuality`, `#grainGradeAfterStorageDays`; `engine/agronomy.ts`; `engine/market-system.ts` | pass |
| `safeStorageMoisture`, `estimateDrying`, `planDryerBatch`, `dryerBatchFuelGallons`, aeration equilibrium | source-verified | `engine/drying.ts#safeStorageMoisture`, `#estimateDrying`, `#planDryerBatch`, `#dryerBatchFuelGallons`, `#aerationEquilibriumMoisturePct`; `tools/registry/storage.ts` | pass |
| Drying conserves dry matter, caps batch at 5000 bu, heat damage only above stated temp | source-verified | `engine/drying.ts#dryGrainLot`, `#MAX_DRYER_BUSHELS_PER_CALL`, `#MAX_DRYING_AIR_TEMP_C`; `engine/infrastructure-assets.ts` | pass |
| Bin-entry safety gate and dust/fire consequence | source-verified | `engine/bin-entry.ts#binEntryAllowed`, `#authorizeStorageEntry`; `engine/drying.ts#binEntryAllowed`; `tools/registry/storage.ts` (`enter_bin`) | pass |
| Spoilage reaches sale price | source-verified | `engine/market-sale-paths.ts#settledLotPriceCents`; `engine/drying.ts#effectiveGradeForLot`; `engine/crop-quality.ts#settlementGradeCapForLot` | pass |

## End-to-end trace

- **Tools**: `manage_storage` (`storage`), `get_storage_status`, `get_inventory`.
- **Handler**: `storageToolEntries` validates actions; `prepBin` posts prep cost and
  stamps validity; `dry_batch`/`aerate`/`move`/`enter_bin` call the engine helpers.
- **Engine mutation**: `dryGrainLot` conserves dry matter (`qty × (100−m)/(100−target)`),
  resets the loss share, clears aeration target; `aerateGrainLot` persists equilibrium;
  `transferGrainLot` preserves the storage record.
- **Night**: `market-system.ts` calls `advanceWetHoldingClocks`,
  `grainNightShrinkLoss`, `siloHeatingRisk` and `grainGradeAfterStorageDays`;
  `agronomy.ts` calls `advanceStoredCropQuality`; `applyCoStoredRiskIndexesNight` refreshes
  co-stored risk.
- **Persisted state**: `InventoryLotState.moisturePct`, `grade`, `storageQuality`,
  `wetHoldingHours`, `aerationEquilibriumTargetPct`, `grainTemperatureC`,
  `coStoredMateRiskIndexes`, `dryingBatches`, `binPrep`.
- **Observation**: `get_storage_status` publishes the grain temperature assumption, air
  source, equilibrium and an aeration alert; `get_nutrient_status`/`get_field_status`
  surface storage state.
- **Ledger/NAV**: fuel, drying fee and service costs post; damaged bushels reduce
  inventory NAV; loss entries are cash-neutral write-downs.
- **Invariants**: `assertDryingBatchState`; storage invariant (`storage-state.ts`);
  negative quantities rejected.

## Notes

- `corn_early` resolves to the corn handling profile via
  `engine/drying.ts#grainHandlingCropIdFor` and `#effectiveGradeForLot`.
- Heat damage is stamped only above the 60 °C ceiling (`MAX_DRYING_AIR_TEMP_C`), so a
  normal dryer run does not create `heat_damaged` grade.
