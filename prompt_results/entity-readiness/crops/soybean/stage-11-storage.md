# Stage 11 - Storage: ideal conditions, rot by condition, spoilage-to-price (`soybean`)

- **Verdict:** Fully functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** 11-13% safe (ideal 13%), bin prep/bait fresh 180 days (0.6/0.45/1.0), mixing at most 2 moisture points, aeration equilibrium; wet holding clock, `grainNightShrinkLoss`, `binSpoilageLossBu`, `siloHeatingRisk`, `binMixingSpoilageShare`, `mycotoxinRiskIndex`; `safeStorageMoisture`, `estimateDrying`, `planDryerBatch`, `aerationEquilibriumMoisturePct`, `advanceStoredCropQuality`, `grainGradeAfterStorageDays`, `advanceWetHoldingClocks`, `binMixingDecision` run at Night and feed `settledLotPriceCents`; dry-matter conservation; bin-entry safety gate.

## Claimed behaviour

A stored soybean lot should lose quantity and grade as a function of moisture, temperature, time, preparation, pests and mixing, and those losses should be visible at sale.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Safe storage band | Pass | `src/farmbench/engine/drying.ts#safeStorageMoisture`; catalog 11-13% |
| Bin prep multipliers | Pass | `src/farmbench/engine/storage-logistics.ts#BIN_PREP_FRESH_DAYS` 180, `#BIN_PREP_MULTIPLIER_PREPPED` 0.6, `#_BAITED` 0.45, `#_UNPREPPED` 1.0, `#BIN_PREP_COST_CENTS` 2,500 |
| Wet holding clock | Pass | `src/farmbench/engine/drying.ts#wetHoldingClockAtHarvest`, `#withWetHoldingClockAtHarvest`; `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` called from `src/farmbench/engine/market-system.ts` (line 531) |
| Night shrink | Pass | `src/farmbench/engine/drying.ts#grainNightShrinkLoss` called from `market-system.ts` (line 676); `#binSpoilageLossBu`, `#storageDecayBu` |
| Mixing damage | Pass | `src/farmbench/engine/storage-logistics.ts#binMixingDecision`, `#binMixingSpoilageShare` via `#binMixingSpreadPct` in `market-system.ts` (line 644) |
| Heating risk | Pass | `#siloHeatingRisk`; `siloHeatingLossBu` priced in `market-system.ts` (lines 665-711) with a `SILO_HEATING` notice |
| Mycotoxin | Pass | `src/farmbench/engine/drying.ts#mycotoxinRiskIndex`, `#MYCOTOXIN_RISK_COEFFICIENT` 0.02, `#SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` 50, `#effectiveGradeForLot`; DON path `src/farmbench/engine/crop-quality.ts#donAdjustedMycotoxinRisk` |
| Grade ageing | Pass | `src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays` called from `market-system.ts` (line 252) and in-place regrading; `#advanceStoredCropQuality` from `src/farmbench/engine/agronomy.ts` (line 2150) |
| Spoilage reaches sale price | Pass | Lot storage record + regraded lot -> `effectiveGradeForLot` -> `settledLotPriceCents` |
| Aeration equilibrium | Pass | `src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct`, `#aerateGrainLot`, `#withAerationMetadata` |
| Drying | Pass | `#estimateDrying` conserves dry matter `qty x (100-m)/(100-target)`; `#planDryerBatch`; `#MAX_DRYER_BUSHELS_PER_CALL` 5,000; `#dryGrainLot` resets loss share and aging clock |
| Heat damage gate | Pass | `#maxDryingAirTempCForCrop`, `#effectiveDryingAirTempC`, `#cropHeatDamageShare` |
| Pests | Pass | `src/farmbench/engine/storage-logistics.ts#storagePestNightGrowth`, `#advanceStoragePestsNight`, `#baitStoragePests`, `#storagePestBuyerGate` |
| Bin-entry safety | Pass | `src/farmbench/engine/drying.ts#binEntryAllowed`, `src/farmbench/engine/infrastructure-assets.ts#authorizeStorageEntry` |

## Trace

`store_grain`/`bin_entry`/`dry_batch` -> storage tools -> `src/farmbench/engine/storage-logistics.ts#transferGrainLot` -> persisted lot `storageStructureId`, `storageQuality`, `wetHoldingHours` -> Night `src/farmbench/engine/market-system.ts#createMarketSystem` (shrink, heating, grades, co-storage indexes) + `advanceStoredCropQuality` -> sale `effectiveGradeForLot` -> `settledLotPriceCents` -> `postLedgerEntry` (storage loss debit) -> NAV.

## Findings

No crop-specific storage defect was found for soybean; the storage-sensitive flag resolves through `src/farmbench/catalog/crops.ts#isStorageSensitiveCrop` and the 1.25 storage multiplier in `src/farmbench/engine/drying.ts#STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER`.

## Notes

`binMixingDecision` is reached at Night through `binMixingSpreadPct`, not only from the storage tool, so the prompt's requirement is met. No runtime probe.
