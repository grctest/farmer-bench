# Stage 11 - Storage: ideal conditions, rot by condition, spoilage-to-price (`oats`)

- **Verdict:** Fully functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** 12-13% moisture (ideal 12.5-13), prep/bait 180 days (0.6/0.45/1.0), mixing at most 2 points, aeration equilibrium; wet clock, `grainNightShrinkLoss`, `binSpoilageLossBu`, `siloHeatingRisk`, `binMixingSpoilageShare`, `mycotoxinRiskIndex`; `safeStorageMoisture`, `estimateDrying`, `planDryerBatch`, `aerationEquilibriumMoisturePct`, `advanceStoredCropQuality`, `grainGradeAfterStorageDays`, `advanceWetHoldingClocks`, `binMixingDecision` run at Night and feed `settledLotPriceCents`; dry-matter-conserving drying; heat damage above the stated temperature; bin-entry gate; 32 lb/bu profile drives shrink/spoilage.

## Claimed behaviour

A stored oats lot should lose quantity and grade with wetness, warmth, time, prep, pests and mixing, and the loss should be visible at sale.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Safe band | Pass | `src/farmbench/engine/drying.ts#safeStorageMoisture`; catalog 12-13% |
| Prep/bait | Pass | `src/farmbench/engine/storage-logistics.ts#BIN_PREP_FRESH_DAYS` 180, `#BIN_PREP_MULTIPLIER_PREPPED` 0.6, `#_BAITED` 0.45, `#_UNPREPPED` 1.0 |
| Wet clock | Pass | `src/farmbench/engine/drying.ts#wetHoldingClockAtHarvest`, `#withWetHoldingClockAtHarvest`; `storage-logistics.ts#advanceWetHoldingClocks` from `src/farmbench/engine/market-system.ts` (line 531) |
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

## Trace

`store_grain` -> storage tools -> `transferGrainLot` -> persisted lot (`storageStructureId`, `storageQuality`, wet hours) -> Night `createMarketSystem` (shrink, heating, co-storage, grade aging) + `advanceStoredCropQuality` -> sale `effectiveGradeForLot` -> `settledLotPriceCents` -> `postLedgerEntry` -> NAV.

## Findings

No oats-specific storage defect was found. The high-airflow/mould concern is realized through the storage-sensitive flag and the mycotoxin index.

## Notes

The 32 lb/bu basis is the lot's unit basis; shrink maths operates on the lot's own bushel quantity. No runtime probe.
