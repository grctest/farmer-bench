# Stage 11 — Storage: ideal conditions, rot by condition, spoilage-to-price

The dry/cool/clean/aerated band, prep/bait multipliers, wet-holding clocks, mixing spread, heating/mycotoxin risk and Night shrink/rot all feed grade and sale price.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| 11–13% safe band, 13% ideal, 60 lb/bu, 3¢/pt shrink | committed-artifact | PASS | `grain-handling.json:35-45` |
| `safeStorageMoisture`, `estimateDrying`, `planDryerBatch`, `aerationEquilibriumMoisturePct` | source-verified | PASS | `drying.ts:68,79,470,515`; consumers `storage.ts:416,888,945`, `observability.ts:156` |
| Prep/bait multipliers 0.6/0.45/1.0, fresh 180 days | source-verified | PASS | `storage-logistics.ts#BIN_PREP_MULTIPLIER_PREPPED#BIN_PREP_MULTIPLIER_BAITED`; `crop-operations.md:23` |
| `advanceStoredCropQuality`, `grainGradeAfterStorageDays`, `mycotoxinRiskIndex` | source-verified | PASS | `crop-quality.ts:465-511,900-919`; `drying.ts:565-`; live `agronomy.ts:1365`, `markets-tool-sell-spot.ts:381` |
| `advanceWetHoldingClocks`, `grainNightShrinkLoss`, `binSpoilageLossBu`, `siloHeatingRisk`, `binMixingSpoilageShare`, `binMixingDecision` run at Night | source-verified | PASS | `storage-logistics.ts:263,441,562,595,623`; `drying.ts:236,295`; live `market-system.ts:233,326,336` |
| EMC path consumed at harvest | source-verified | PASS | `harvest-moisture.ts:281` |
| Bin-entry safety gate exists rather than free action | source-verified | PASS | `drying.ts#binEntryAllowed:740`; `bin-entry.ts:77` |
| 3¢/pt shrink charged from 60 lb/bu profile; drying dry-matter conserving | source-verified | PASS | `grain-handling.json:39,45`; `drying.ts#estimateDrying`; `crop-operations.md:51` |

## Full trace

- **Public tool/action + exact schema.** `store_grain`/`bin_entry` (storage domain) with lot id, moisture, bin; `aerate_bin`, `plan_dryer_batch`, `get_storage_status`, `manage_logistics`. `dry_run` not in storage domain (`registry.ts:198-209`); generated closed schemas (`registry.ts:242-256`).
- **Registration/availability predicate.** `storageToolEntries`/`logisticsToolEntries` in `TOOL_REGISTRY` (`registry.ts:83,147`); single registration (`registry.ts:432-441`); phase gates.
- **Handler.** `bin_entry` validates lot via `binEntryAllowed` (`bin-entry.ts:77`) — v3 fixed unknown-lot corruption (`agent-readiness.md:72`); `planDryerBatch` sizes fuel/capacity (`storage.ts:416`).
- **Engine mutation.** `advanceStoredCropQuality` quantizes lot quantity/value and regrades via `grainGradeAfterStorageDays` (`crop-quality.ts:501-507`); `grainNightShrinkLoss` applies mixing/prep/heating losses to stored bushels (`market-system.ts:326`).
- **Scheduler/Night caller.** `market-system.ts#createMarketSystem` night pass calls `advanceWetHoldingClocks`, `grainNightShrinkLoss`, `siloHeatingRisk` (`market-system.ts:233,326,336`); agronomy night calls `advanceStoredCropQuality` (`agronomy.ts:1365`); silo-heating event fires only when `siloHeatingRiskLots` non-empty (`storage-logistics.ts:502-515`).
- **Persisted state + invariants.** Lot `storageQuality` (storability, stored day, lossPct), `wetHoldingHours`, bin prep/bait dates; invariants require integer quantities (`invariants.ts:11`).
- **Observation/alert.** `get_storage_status` and `observe-views.ts:367-395` publish `mycotoxinRiskIndex`; `siloHeatingRisk` notice.
- **Ledger/NAV settlement.** Spoilage reduces lot quantity/value → lower cash at `settledLotPriceCents` and lower NAV; drying fuel/shrink post to ledger.
- **Exact source symbols.** `drying.ts#safeStorageMoisture:68#estimateDrying:79#planDryerBatch:470#aerationEquilibriumMoisturePct:515#mycotoxinRiskIndex:565#grainNightShrinkLoss:236#binEntryAllowed:740`, `storage-logistics.ts#advanceWetHoldingClocks:263#siloHeatingRisk:441#binMixingDecision:562#binMixingSpoilageShare:595#binSpoilageLossBu:623`, `crop-quality.ts#advanceStoredCropQuality:465#grainGradeAfterStorageDays:900`, `market-system.ts:233,326,336`.
- **Evidence class.** Source-verified; profile values committed-artifact; runtime not re-probed.

## Stage verdict

**Fully functional.** No soybean-specific storage defect found in source.
