# Gate 1 — Triggerable and reachable

> Required proof: a public plant/harvest/spray/store order or Night path reaches each omission;
> the frost-tail and explicit-0.65 drought cases must be reachable.

**Verdict: Pass (with two caveats carried to Gates 6 and 8).**
Run identity: seed 1, requested `standard`/`full`/`herd`/`baseline`/`standard`/`pragmatist`,
resolved `realism_v1`/`individual`, 365 days (730 for year-boundary). Runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `plant_field` (field_work, phase `*`; `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`), `harvest_field` (phase `*`, optional `headerId`, combine settings, `frostOverride`), `spray_field` (M/A/E), `fertilise_field`, `irrigate_field`; `activate_work_order` (`src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`); `manage_storage` / `store_grain` / `dry_batch` / `aerate` (`src/farmbench/tools/registry/storage.ts#storageToolEntries`); `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`); `settle_elevator` (`src/farmbench/tools/registry/logistics.ts#logisticsToolEntries`). |
| Registration and availability predicate | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` is the immutable superset; `#availableToolsForState` filters by phase, prerequisite domain and farm state. Sorghum needs no special domain: field_work/markets/storage are always present on the opening farm. |
| Handler | `#createPlantingWorkOrder` (`src/farmbench/tools/registry-work-order-planting.ts`), `#createHarvestWorkOrder` (`src/farmbench/tools/registry-work-order-harvest.ts`), `#createTerminateWorkOrder` (`src/farmbench/tools/registry-work-orders.ts`), storage handlers in `src/farmbench/tools/registry/storage.ts`. |
| Engine mutation | Planting mints a persisted `cropStand` (`src/farmbench/engine/crop-completion.ts#applyPlantCompletion` → `src/farmbench/engine/phenology.ts#createCropStand`); harvest settles the lot (`src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` → `src/farmbench/engine/harvest.ts#harvestToInventory`). |
| Scheduler/Night caller | `src/farmbench/engine/scheduler/index.ts` advances queued orders and calls `applyCropWorkOrderCompletion` when an order reaches `complete`; agronomy advances the stand each tick and Night closes the day. |
| Persisted state | `field.cropStand` (cropId `sorghum`), soil N/P/K and water, `field.weedSeedbank`, `field.fieldHistory`, inventory lots with `productId: 'sorghum'`, ledger postings, notices. |
| Observation/alert | `get_field_status`/`get_crop_guide`; `crop:water_stress` alert with `get_soil_report`; frost damage, lodging and standing-shatter alerts (`src/farmbench/engine/observe-alerts.ts`); `SILO_HEATING` / `WET_HOLDING_SPOILAGE` notices; `get_storage_status` risk readout. |
| Recovery action | Replant after a failed stand (harvest/terminate gates in `#terminationAllowedForStand` / `#createPlantingWorkOrder`), drying/aeration, disposal of refused lots. |
| Buyer/disposal gate | `sell_spot` severe-moisture gate at the sorghum profile (18%), `settledLotPriceCents`, `buildSettlementTicket`; refused-lot disposal. |
| Ledger/NAV settlement | `src/farmbench/engine/ledger.ts#postLedgerEntry`; inventory and growing crops enter `src/farmbench/engine/scoring.ts#computeNav`. |
| Exact source symbols | `src/farmbench/catalog/data/crops/sorghum.json`; `src/farmbench/catalog/schemas.ts#CROP_IDS`; `src/farmbench/engine/yield.ts#WATER_STRESS_KY`, `#waterStressCropIdFor` (`sorghum → 'sorghum'`), `#waterStressStageFor` (always `overall`), `#etDeficitYieldFactor`; `src/farmbench/engine/agronomy.ts#etWaterQualityFactor` (live at the tick). |
| Evidence class | source-verified; catalog values committed-artifact. |

## Reachability notes

- **Frost tail is reachable.** The catalog planting window runs to Jul 5 (Jan day 186) while the
  published final-planting day is Jan 170 (Jun 19, `src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_DAYS`
  via `NON_RMA_FINAL_PLANTING_DAYS`). A Jul 5 planting is bookable, is priced `void_uninsured`
  (0.7 fitness, `#FINAL_PLANTING_VOID_FACTOR`) plus the 0.6%/day late tier from Jan 172
  (`#CALIBRATED_PLANTING_WINDOWS.sorghum`), and the stand is killed by frost through
  `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` at the default 0 °C hardiness
  (`src/farmbench/engine/weather.ts#frostHardinessForCrop`, no sorghum entry).
- **Explicit-0.65 drought is reachable.** `waterStressCropIdFor('sorghum')` returns `'sorghum'`,
  `waterStressStageFor` returns `'overall'` for every stage, and `kyForCropStage('sorghum','overall')`
  returns 0.65. The value is consumed at `src/farmbench/engine/agronomy.ts:1946` inside
  `etWaterQualityFactor`, whose result becomes the stand's `waterQuality` in the daily quality product.
- **Caveat (Gate 6):** sorghum is absent from `FROST_CROP_HARDINESS_C`, so
  `src/farmbench/engine/water-rights.ts#frostPlantingGate` (keyed off `FROST_TENDER_CROPS`) returns
  `gated: false` and a May/June frost does not require an override at planting, even though the
  agronomy kill gate would kill the stand at about −2.2 °C (0 °C hardiness, tender slope 2.2).
- **Caveat (Gate 8):** the sorghum grain profile has `elevator_shrink_pct_per_moisture_point: null`
  and `elevator_drying_fee_cents_per_bu_per_point: null`, so wet sorghum settles with zero scale
  shrink and a flat 8¢/bu drying charge.

Historical lead: the prior sorghum audit claimed this same reachability; it is not used as proof.
