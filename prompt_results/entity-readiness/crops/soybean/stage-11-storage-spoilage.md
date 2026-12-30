# Stage 11 — Storage: ideal conditions, rot by condition, spoilage-to-price

**Outcome:** fully functional (source-verified).

## Evidence matrix

| Check | Evidence class | Source symbol / path | Status |
|---|---|---|---|
| Safe-storage band 11–13%, ideal 13%, severe 18%, shrink 3 ¢/pt on 60 lb/bu profile | source-verified | `catalog/data/grain-handling.json` soybean; `engine/drying.ts#safeStorageMoisture`, `#dryingGateForCrop` | pass |
| Bin prep: fresh 180 days, multipliers 0.6 prepped / 0.45 baited / 1.0 unprepped | source-verified | `engine/storage-logistics.ts#BIN_PREP_FRESH_DAYS`, `#binPrepSpoilageMultiplier` | pass |
| Drying dry-matter conserving (shrinks mass by moisture difference) | source-verified | `engine/drying.ts#estimateDrying`; `planDryerBatch`; `dry_batch` tool | pass |
| `grainNightShrinkLoss`, `binSpoilageLossBu` remove bushels at Night | source-verified | `engine/drying.ts#grainNightShrinkLoss`; `engine/market-system.ts` Night pass | pass |
| Wet holding clock advances at Night and fires `WET_HOLDING_LIMIT` | source-verified | `engine/storage-logistics.ts#advanceWetHoldingClocks`; `market-system.ts` | pass |
| `siloHeatingRisk` >20% moisture / >20 °C / >24 h; priced loss | source-verified | `engine/storage-logistics.ts#siloHeatingRisk`; `market-system.ts` (`siloHeatingLossBu`) | pass |
| Bin mixing: >2 pt spread blocked / spoilage share | source-verified | `engine/storage-logistics.ts#BIN_MOISTURE_SPREAD_LIMIT_PCT`, `#binMixingDecision`, `#binMixingSpoilageShare`; `drying.ts`; `storage.ts` | pass |
| `mycotoxinRiskIndex` drives sample grade at sale | source-verified | `engine/drying.ts#mycotoxinRiskIndex`; `market-sale-paths.ts#settlementGradeCapForLot`; `sell_spot` | pass |
| `advanceStoredCropQuality` and `grainGradeAfterStorageDays` (1.5× for storage-sensitive soybean) | source-verified | `engine/crop-quality.ts#advanceStoredCropQuality`, `#grainGradeAfterStorageDays`; `agronomy.ts` Night | pass |
| Aeration to equilibrium with EMC; `aerateGrainLot` | source-verified | `engine/drying.ts#aerationEquilibriumMoisturePct`, `#aerateGrainLot` | pass |
| Bin-entry safety gate (dust load, observer) | source-verified | `engine/infrastructure-assets.ts#authorizeStorageEntry`; `tools/registry/storage.ts` `enter_bin` | pass |
| Spoilage reaches sale price | source-verified | lot quantity/value/grade after Night -> `settledLotPriceCents` | pass |

## End-to-end trace

- **Tools**: `manage_storage` (`estimate`, `prep_bin`, `bait`, `enter_bin`,
  `dry_batch`, `aerate`, `move`, `set_drying_temp`, `bin_prep_status`),
  `get_inventory`, `get_observation`.
- **Night callers**: `market-system.ts` Night advances wet-holding clocks,
  computes prep multiplier, mixing spread, shrinks bushels, applies heating
  loss, then regrades lots; `agronomy.ts` Night runs `advanceStoredCropQuality`.
- **Mutation**: lot quantity, grade, `storageQuality`, `wetHoldingHours`,
  `dryingFeePaidCents`, aeration equilibrium stamps.
- **Observation**: `get_inventory` and observation alerts publish lot
  moisture, wet-holding, heating risk, storage quality and spoilage.
- **Settlement/NAV**: lower quantity/grade/value flows into
  `settledLotPriceCents`; the ledger carries the inventory write-down.

## Notes

- The Night shrink and grade paths are shared with corn/other grain; soybean's
  `storage_sensitive` flag makes grade aging 1.5× faster and multiplies Night
  spoilage.
- Soybean's handling class is `grain` in the catalog (not `oilseed`), so the
  grain silo-heating thresholds (20%/20 °C/24 h) apply, matching the prompt's
  "roughly 20% moisture and 20 °C for a day".
- `safeStorageMoisture` is a threshold predicate; the drying/aeration tools
  enforce the actual clearing of the wet clock.

