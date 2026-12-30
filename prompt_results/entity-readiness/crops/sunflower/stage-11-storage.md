# Stage 11 — Storage: ideal conditions, rot by condition, spoilage-to-price

## Verdict: Fully functional (source-verified)

Storage is implemented end to end: the 8–10% safe band, bin prep/bait
multipliers, wet-holding clock, oilseed self-heating at a lower threshold
than grain, bin-mixing spoilage, mycotoxin index, aeration equilibrium,
dry-matter-conserving drying, a bin-entry confined-space gate and nightly
grade/shrink settlement that feeds `settledLotPriceCents`.

## Evidence matrix

| Gate | Public surface | Handler / engine mutation | Night/tick caller | Persisted truth | Observation / alert | Settlement / scoring | Source symbol | Class |
|---|---|---|---|---|---|---|---|---|
| Safe storage 8–10% | `get_storage_status`, `get_crop_guide` | `safeStorageMoisture`, `dryingGateForCrop` | — | lot moisture | `safeStorageMoistureMin/Max` | grade / storage | `engine/drying.ts#safeStorageMoisture` | source-verified |
| Drying estimate | `manage_storage` `dry_batch` | `estimateDrying` dry-matter conservation `qty × (100−m)/(100−t)` | `dryGrainLot` | moisture, quantity, `dryingFeePaidCents` | status | fuel + fee ledger | `engine/drying.ts#estimateDrying` | source-verified |
| Dryer batch | `manage_storage` `plan_dryer` | `planDryerBatch` (5000 bu cap) | Night controller | `dryingBatches` | status | fuel/fee once-key | `engine/drying.ts#planDryerBatch` | source-verified |
| Aeration | `manage_storage` `aerate` | `aerateGrainLot` → `aerationEquilibriumMoisturePct` | Night `expireAerationEquilibria` | `lastAerationAir`, equilibrium stamp | aeration alert | moisture/risk | `engine/drying.ts#aerationEquilibriumMoisturePct` | source-verified |
| Night shrink | market Night | `grainNightShrinkLoss` (oilseed: quantity/30, loss ×30 back) | `createMarketSystem` Night | lot quantity, `valueCents` | storage shrink | cash-neutral value | `engine/drying.ts#grainNightShrinkLoss` | source-verified |
| Wet holding clock | market phase + Night | `advanceWetHoldingClocks` (24 h/day) | `createMarketSystem` | `wetHoldingHours` | `WET_HOLDING_LIMIT` notice | shrink | `engine/storage-logistics.ts#advanceWetHoldingClocks` | source-verified |
| Bin prep / bait | `manage_storage` | `binPrepSpoilageMultiplier` 0.6 prepped / 0.45 baited / 1.0 unprepped (180 d) | Night | structure prep/bait stamps | status | shrink | `engine/storage-logistics.ts#BIN_PREP_MULTIPLIER_PREPPED` | source-verified |
| Silo heating | `get_storage_status`, Night | `siloHeatingRisk(…, oilseed=true)` thresholds 15% / 15 °C / 12 h; 0.2% loss/day | market Night | `wetHoldingHours`, `grainTemperatureC` | `SILO_HEATING` notice | loss + grade | `engine/storage-logistics.ts#siloHeatingRisk` | source-verified |
| Bin mixing | Night | `binMixingSpoilageShare` >2 pt spread, ×0.04/pt capped 25% | market Night | lot moisture / structure | — | extra loss | `engine/storage-logistics.ts#binMixingSpoilageShare` | source-verified |
| Mycotoxin risk | `get_storage_status`/sales | `mycotoxinRiskIndex` (0.02 × wetness × warmth) | sale/Night | `mycotoxinRisk` | `sampleGradeSuspected` | `sample` grade ≥50 | `engine/drying.ts#mycotoxinRiskIndex` | source-verified |
| Grade aging | Night + night | `advanceStoredCropQuality` + `grainGradeAfterStorageDays` | `agronomy` Night / market Night | `lot.grade` | readout | `settledLotPriceCents` | `engine/crop-quality.ts#grainGradeAfterStorageDays` | source-verified |
| Storage-sensitive flag | catalog | `isStorageSensitiveCrop('sunflower')` → ×1.25 shrink | market Night | `storage_sensitive` flag | — | shrink | `engine/drying.ts#STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER` | source-verified |
| Bin-entry safety | `bin_entry` | `authorizeStorageEntry` / `binEntryAllowed` confined-space gate | tool | entry authorization | advice | blocks unsafe entry | `engine/infrastructure-assets.ts#authorizeStorageEntry`, `engine/drying.ts#binEntryAllowed` | source-verified |

## End-to-end trace

- **Exposed.** `manage_storage` (`storage`, `M/A/E`) offers prep, bait,
  dry_batch, aerate and status. `get_storage_status` publishes the lot's
  moisture, grain temperature, `siloHeatingRisk` estimate, aeration
  equilibrium, `mycotoxinRiskIndex` and `sampleGradeSuspected`.
- **Executed.** `manage_storage` updates the persisted structure preparation
  record, the lot moisture and `dryingFeePaidCents`. `dryGrainLot` conserves
  dry matter (`output = qty × (100 − moisture)/(100 − target)`), charges fuel
  and fee once, restarts the day-based aging clock and drops stale aeration
  stamps. Aeration resolves the day's air through
  `weatherForStateRead`, caps fan hours per day, charges its own fan rate and
  writes the equilibrium target only when the lot approached it.
- **Night.** `createMarketSystem`'s Night pass advances every lot's wet
  holding hours, then applies `grainNightShrinkLoss` (oilseed quantities are
  converted to a 30 lb/bu equivalent for the curve and back to pounds),
  records `SILO_HEATING` notices with a real one-night loss
  (`SILO_HEATING_LOSS_RATE_PER_DAY = 0.002`), applies the oilseed thresholds
  (15% moisture / 15 °C / 12 h) via `siloHeatingRisk`, adds bin-mixing
  spoilage for a >2 pt co-located spread, computes `mycotoxinRiskIndex`, ages
  the grade via `grainGradeAfterStorageDays` and updates `storageLossPct`.
  `advanceStoredCropQuality` is the single writer for root storage and ages
  grain/oilseed grades in place.
- **Spoilage to price.** The Night writes a lower `quantity`, `valueCents`
  and possibly a lower `grade` on the lot; `settledLotPriceCents` and
  `sell_spot` consume that persisted truth, so a badly stored lot visibly
  earns less. The grade is capped at `sample` when the mycotoxin index
  reaches 50.
- **Bin entry.** `bin_entry` goes through the confined-space authorisation
  gate (`authorizeStorageEntry`, `binEntryAllowed`), so storage entry is a
  safety decision, not a free action.
- **Prompt-vs-source note.** The prompt describes oilseed self-heating
  "above roughly 20% moisture and 20 °C for a day"; the current oilseed gate is
  stricter and provisional at 15% / 15 °C / 12 h
  (`SILO_HEATING_OILSEED_THRESHOLDS`), by design.

## Findings (this stage)

No new storage defect. F-02 means a wet lot may avoid a sale refusal at a
direct outlet, but its stored status still shows the risk.

## Stage conclusion

Storage is a complete modelled loop from harvest wet clock → prep/aeration →
Night rot/self-heating → grade/quantity/value → sale.

