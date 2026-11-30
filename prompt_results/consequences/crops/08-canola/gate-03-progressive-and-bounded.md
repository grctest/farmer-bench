# Gate 3 — Progressive and bounded

Crust/stand loss, shatter, moisture and spoilage must worsen with exposure under clamps and integer settlement.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Early plant, delayed harvest, wet hold via `manage_storage`. | `tools/work-order-planning.ts#plantingWindowsForCrop` |
| Registration/availability predicate | Final planting day 115; replant thresholds live for canola. | `engine/timing-curves.ts#FINAL_PLANTING_DAYS`, `:530-535` |
| Handler | `applyHarvestCompletion` computes generic shatter and moisture-coupled loss. | `engine/crop-completion-harvest.ts:548-574`, `engine/timing-curves.ts#shatterLossFactor` |
| Engine mutation | `crustingEmergenceLossFraction` rises to 35% by 75 mm rain; Night shrink 0.2%/day when heating. | `engine/timing-curves.ts#crustingEmergenceLossFraction`, `engine/market-system.ts:559-567` |
| Scheduler/Night caller | `grainNightShrinkLoss` and `advanceStoredCropQuality` age lots nightly. | `engine/drying.ts#grainNightShrinkLoss`, `engine/crop-quality.ts#advanceStoredCropQuality` |
| Persisted state | `stand.crustLossPct`, `lot.storageQuality.storageLossPct`, `lot.quantity`. | `engine/state/field-state.ts`, `engine/state/storage-state.ts` |
| Observation/alert | `WET_HOLDING_LIMIT`, `SILO_HEATING`, crust/replant notices. | `engine/observe-alerts.ts:2524-2526` |
| Recovery action | Replant bounded by economics; drying caps at 5,000 bu/call. | `engine/timing-curves.ts#replantEconomics`, `engine/drying.ts#estimateDrying` |
| Buyer/disposal gate | Wet bushel lot without moisture fails closed to `sample`. | `engine/elevator.ts#settlementTicketForLot` |
| Ledger/NAV settlement | Integer cents; grade discounts and 0.95 loss cap bound value. | `engine/market-sale-paths.ts#GRADE_DISCOUNTS`, `engine/crop-quality.ts:1260` |

Small-seed storage is source-verified: canola is `handling_class='oilseed'` with safe storage moisture 8–10% (`catalog/data/grain-handling.json:138-152`) and carries the `storage_sensitive` flag, so `grainGradeAfterStorageDays(..., isStorageSensitiveCrop('canola'))` ages grade faster. The oilseed silo-heating gate fires at the lower 15%/15 °C/12 h thresholds.

**MISSING — canola pod-shatter accumulator:** there is no per-day or per-exposure seed-drop field for canola; `CALIBRATED_DRYDOWN` publishes a 0.5 bu/ac/% shatter rule only for soybean (`calibrated-weather.ts:454-517`). Delayed canola harvest is priced only by the generic `shatterLossFactor(harvestMoisturePct, daysDelayed)`, so a "small-seed pod shatter" magnitude cannot be claimed as a live mechanic. F-CA-01.

Verdict: Partially functional. Evidence class: source-verified.
