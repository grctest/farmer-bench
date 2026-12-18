# Stage 11 — Storage: ideal conditions, rot by condition, spoilage-to-price

**Result: fully functional.** Gates E/R/X/F/O/S/P pass (source-verified).

## Evidence matrix

| Claim | Exact source symbol | Class |
|---|---|---|
| Safe band 13–13.5%, severe 18%, 56 lb/bu are sorghum's own | `catalog/data/grain-handling.json#sorghum` (`safe_storage_moisture_pct`, `elevator_severe_moisture_pct`, `test_weight_lb_per_bu`); `drying.ts#grainHandlingCropIdFor` resolves the crop profile rather than a default | source-verified |
| Dry-matter-conserving drying; heat damage only above ceiling | `drying.ts#estimateDrying` (`output = qty × (100−m)/(100−target)`), `#planDryerBatch`, `#MAX_DRYER_BUSHELS_PER_CALL`, `#maxDryingAirTempCForCrop`, `#cropHeatDamageShare` | source-verified |
| Mycotoxin index / sample grade | `drying.ts#mycotoxinRiskIndex` (`MYCOTOXIN_RISK_COEFFICIENT 0.02`, wetness >14%, warmth >10 °C), `#SAMPLE_GRADE_MYCOTOXIN_THRESHOLD`, `#effectiveGradeForLot` | source-verified |
| Aeration to equilibrium | `drying.ts#aerationEquilibriumMoisturePct`; `crop-quality.ts#donAdjustedMycotoxinRisk`; `storage-logistics.ts#withAerationMetadata` | source-verified |
| Wet clock, Night shrink, heating | `storage-logistics.ts#advanceWetHoldingClocks` (called at `market-system.ts:528`), `#siloHeatingRisk`, `drying.ts#grainNightShrinkLoss`, `#STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER 1.25`; `grain-handling.json#sorghum.short_term_holding_hours 24–36` | source-verified |
| Bin prep 0.6 / 0.45 / 1.0, fresh 180 days | `storage-logistics.ts#BIN_PREP_MULTIPLIER_PREPPED/BAITED/UNPREPPED`, `#BIN_PREP_FRESH_DAYS = 180` | source-verified |
| Mixing spread >2 points | `storage-logistics.ts#BIN_MOISTURE_SPREAD_LIMIT_PCT = 2`, `#binMixingSpoilageShare`, `#binSpoilageLossBu` | source-verified |
| Night grade aging feeds sale price | `crop-quality.ts#advanceStoredCropQuality` (called at `agronomy.ts:2196`), `#grainGradeAfterStorageDays` (`storageSensitive` ×1.5 for sorghum); `drying.ts#effectiveGradeForLot`; `market-sale-paths.ts#settledLotPriceCents` | source-verified |
| Bin-entry safety gate | `drying.ts#binEntryAllowed` (oxygen ≥19.5%, harness, standby, no crust) — personnel safety only, never lot intake | source-verified |

## Full trace

- **Public tools.** `manage_storage` (`store`, `dry_batch`, `aerate`, `bin_prep`,
  `bait`, `transfer`, `status`), `get_storage_status`, `dry_batch`,
  `sell_spot`/`settle_elevator` (read the persisted lot), `inspect_lot`.
- **Registration/availability.** `tools/registry/storage.ts#storageToolEntries`
  and `#storageIntakeRuleReadout`; capacity/safety gates at intake
  (`storageCapacityAvailable`, `binEntryAllowed`); phase locks apply.
- **Handlers.** `drying.ts#dryGrainLot`, `#planDryerBatch`, `#recordFinishedDryingBatch`;
  `storage-logistics.ts#transferGrainLot`, `#baitStoragePests`, `#clearCoStorageStamps`.
- **Engine mutation.** One persisted `storageQuality` record per lot: `storedDay`,
  `handlingClass`, moisture copy, aeration equilibrium, bin prep, wet hours, DON,
  co-stored mate indexes. Night passes shrink bushels (`grainNightShrinkLoss`,
  `binSpoilageLossBu`) and regrade in place (`advanceStoredCropQuality`), dropping
  zero-quantity lots.
- **Scheduler/Night caller.** `market-system.ts#createMarketSystem` Night:
  `advanceWetHoldingClocks`, co-stored risk stamps, shrink/heating notices;
  `agronomy.ts#createAgronomySystem` Night: `advanceStoredCropQuality`.
- **Persisted state/invariants.** `InventoryLot.quantity`, `.moisturePct`,
  `.grainTemperatureC`, `.wetHoldingHours`, `.donRiskPct`, `.storageQuality`,
  `.storageStructureId`; `drying.ts#assertDryingBatchState`; `assertStateInvariants`.
- **Observation/alert.** `get_storage_status` publishes grain temperature with the
  `provisional_assumption` label when absent; `observe-alerts.ts` emits
  `WET_HOLDING_LIMIT`, `WET_HOLDING_SPOILAGE`, bin-heating and buyer contamination
  holds, each with an enabling tool.
- **Ledger/NAV.** Drying fuel/fee post once via `dryerBatchOnceKey`; shrink is a
  cash-neutral inventory write-down; remaining lot value prices through
  `settledLotPriceCents` into `scoring.ts#collectRawSums`.

## Conclusion

Storage is the strongest part of the sorghum loop: a wet, warm, unprepped, mixed bin
visibly loses bushels Nightly and regrades to `sample` through the crop's own 13–13.5%
safe band and 18% severe gate, and every outlet reads the same persisted lot.
No sourcing defect found.
