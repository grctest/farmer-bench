# Stage 11 - Storage: ideal conditions, rot by condition, spoilage-to-price (`sorghum`)

- **Verdict:** Fully functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** 13-13.5% moisture (ideal 13-14), prep/bait 180 days (0.6/0.45/1.0), mixing at most 2 points, aeration equilibrium; wet clock, `grainNightShrinkLoss`, `binSpoilageLossBu`, `siloHeatingRisk`, `binMixingSpoilageShare`, `mycotoxinRiskIndex`; `safeStorageMoisture`, `estimateDrying`, `planDryerBatch`, `aerationEquilibriumMoisturePct`, `advanceStoredCropQuality`, `grainGradeAfterStorageDays`, `advanceWetHoldingClocks`, `binMixingDecision` run at Night and feed `settledLotPriceCents`; dry-matter-conserving drying; heat damage above the stated temperature; bin-entry gate; 13-13.5% and 18% are sorghum's own values, not corn's.

## Claimed behaviour

A stored sorghum lot should lose quantity and grade with wetness, warmth, time, prep, pests and mixing, and that loss should be visible at sale.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Safe band | Pass | `src/farmbench/engine/drying.ts#safeStorageMoisture`; catalog sorghum 13-13.5% |
| Prep/bait | Pass | `src/farmbench/engine/storage-logistics.ts#BIN_PREP_FRESH_DAYS` 180, `#BIN_PREP_MULTIPLIER_PREPPED` 0.6, `#_BAITED` 0.45, `#_UNPREPPED` 1.0 |
| Wet clock | Pass | `src/farmbench/engine/drying.ts#wetHoldingClockAtHarvest`; `storage-logistics.ts#advanceWetHoldingClocks` from `src/farmbench/engine/market-system.ts` (line 531) |
| Night shrink | Pass | `#grainNightShrinkLoss` from `market-system.ts` (line 676); `#binSpoilageLossBu` |
| Mixing | Pass | `#binMixingDecision` -> `#binMixingSpoilageShare` -> `binMixingSpreadPct` in `market-system.ts` (line 644) |
| Heating | Pass | `#siloHeatingRisk` + `siloHeatingLossBu` priced in `market-system.ts` (lines 665-711) |
| Mycotoxin | Pass | `#mycotoxinRiskIndex`, `#effectiveGradeForLot`; `src/farmbench/engine/crop-quality.ts#donAdjustedMycotoxinRisk` |
| Grade ageing | Pass | `src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays` (from `market-system.ts` line 252); `#advanceStoredCropQuality` (from `agronomy.ts` line 2150) |
| Reaches price | Pass | regraded lot -> `effectiveGradeForLot` -> `settledLotPriceCents` |
| Aeration / drying | Pass | `#aerationEquilibriumMoisturePct`, `#aerateGrainLot`, `#estimateDrying` (dry-matter conserving), `#planDryerBatch`, `#dryGrainLot` |
| Heat damage gate | Pass | `#maxDryingAirTempCForCrop`, `#effectiveDryingAirTempC`, `#cropHeatDamageShare` |
| Pests | Pass | `storage-logistics.ts#storagePestNightGrowth`, `#advanceStoragePestsNight`, `#baitStoragePests`, `#storagePestBuyerGate` |
| Bin entry | Pass | `src/farmbench/engine/drying.ts#binEntryAllowed`; `infrastructure-assets.ts#authorizeStorageEntry` |
| Own profile values | Pass | grain-handling sorghum row (13-13.5 safe, 18 severe, 56 lb/bu) is read by `grainHandlingCropIdFor`/`grainMoistureBandsForCrop` |

## Trace

`store_grain` -> storage tools -> `transferGrainLot` -> persisted lot -> Night `createMarketSystem` (shrink, heating, co-storage, grade aging) + `advanceStoredCropQuality` -> sale `effectiveGradeForLot` -> `settledLotPriceCents` -> `postLedgerEntry` -> NAV.

## Findings

No sorghum-specific storage defect was found.

## Notes

The tight-packing/high-airflow note is realized through the storage-sensitive flag and the mycotoxin index. No runtime probe.
