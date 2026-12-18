# Gate 1 — Triggerable and reachable (potato)

Verdict: **Partial** [source-verified; no runtime probe].

## Trace tuple

| Field | Record |
|---|---|
| Public tool/action and schema | `plant_field` (field_work, order 11, M/A/E), `harvest_field` (18), `spray_field` (15), `store_root_crop` (storage 26.5), `configure_root_store` (26.7), `manage_storage` (25, action `protect_clamp`), `sell_spot`, `sell_direct` (market_channels), `sign_marketing_contract` (markets 37), `sign_specialty_contract` (31.5), `file_specialty_document` (31.6), `sample_lot` (31.7), `get_specialty_terms` (31.9), `settle_specialty_contract` (33), `process_harvest_lot` (142), `get_replant_advice` (6.8), `get_field_status` (1.5), `get_crop_guide` (7.5), `donate` (community 87) |
| Registration / availability predicate | `TOOL_REGISTRY` is the immutable superset; `availableToolsForState` filters by phase and `prerequisite` domain only. Field/storage/market tools are provider-visible in their phases; `hire_contractor` is the only external-labor state gate. [source-verified `src/farmbench/tools/registry.ts#availableToolsForState`] |
| Handler | `fieldWorkToolEntries`, `storageToolEntries`, `marketsToolEntries`, `specialtyMarketToolEntries`, `marketChannelsToolEntries`, `communityToolEntries` |
| Engine mutation | stand creation (`crop-completion.ts#applyPlantCompletion`), blight pressure (`agronomy.ts#createAgronomySystem`), harvest lot (`crop-completion-harvest.ts#applyHarvestCompletion`), cellar decay (`crop-quality.ts#advanceStoredCropQuality`), clamp protection (`storage.ts#protectClampPaid`) |
| Scheduler/Night caller | agronomy Night pass; scheduler work-order completion; finance Night (insurance/obligations); market-system Night |
| Persisted state | `field.cropStand`, `field.cropQuality.blightPressure`, `field.plowRequiredNext`, inventory lot (`grade`, `bruisePct`, `storageQuality.storability/storageLossPct/cellarRotPct/clampCondition`), ledger, `market.contracts`, `extendedSystems.marketSalePaths` specialty contracts |
| Observation/alert | `get_field_status`, `buildObservation`, `cropSprayWindowAlert`, `rootHoldingAlerts`, `potatoFieldCureForecast`, `plowRequiredAlert`, `contractSettlement` note |
| Recovery action | replant (`get_replant_advice`/`plant_field replant`), `spray_field`, `protect_clamp`, `configure_root_store`, `process_harvest_lot`, `donate`, next-season till |
| Buyer/disposal gate | `settledLotPriceCents` → `contractSaleMode` strict gate; `refusedLotDisposal`; specialty settlement `settle_specialty_contract` |
| Ledger/NAV settlement | `postLedgerEntry`, `sellSpotLot`, `postSpecialtySettlement`, `computeNav`/`forcedLiquidationNav` |
| Exact source symbol | `src/farmbench/engine/timing-curves.ts#CALIBRATED_PLANTING_WINDOWS`, `#FINAL_PLANTING_DAYS`; `src/farmbench/engine/crop-quality.ts#potatoBlightPressure`, `#potatoCureOutcome`; `src/farmbench/tools/registry/storage.ts#store_root_crop` |
| Evidence class | source-verified |

## What is reachable

- **Late planting.** After the Apr 25 optimum, `calibratedPlantingYieldFactor` charges 0.008/day from day 116 to 140 and 0.008/day open-ended after that; after day 140 `finalPlantingCoverage` returns `void_uninsured` and `applyPlantCompletion` multiplies 0.7. The catalog-window warning is non-blocking. [source-verified `timing-curves.ts#CALIBRATED_PLANTING_WINDOWS.potato`, `#FINAL_PLANTING_DAYS`, `crop-completion.ts#applyPlantCompletion`]
- **Too-early/cold planting.** Below the 7.2 °C seedbed gate the whole-field and zoned handlers refuse with `COLD_SEEDBED_ZERO_YIELD`; just above it, germination quality is scaled by `germinationFactor` (0.5 at exactly 7.2 °C rising to 1 at 11.2 °C). There is no named seed-piece-rot state; the cold effect is seed quality only. [source-verified `registry-work-order-planting.ts#createPlantingWorkOrder`, `#createZonedPlantingWorkOrder`, `varieties.ts#germinationFactor`]
- **Skipped blight spray.** `potatoBlightPressure` is written nightly from weather, stage and prior potato seasons; harvest folds it into cure grade/storability and `potatoBlightTimingAdjustment`. [source-verified `agronomy.ts`, `crop-quality.ts`]
- **Skipped harvest.** A mature stand is never killed by frost/heat/drought (`evaluateCropKillGates` skips `mature`), persists across day 365, and blocks replanting (`FIELD_OCCUPIED`/`ZONE_OCCUPIED`). [source-verified `crop-kill-gates.ts#evaluateCropKillGates`, `registry-work-order-planting.ts`]
- **Machine misuse.** A generic digger on a potato harvest is refused (`IMPLEMENT_INCOMPATIBLE`) at booking/activation unless a scoped lifter or header is bound. A generic planter (empty crop_scope) is accepted with no potato-specific penalty. [source-verified `machine-capability.ts#machineCapabilityVerdict`, `registry-work-order-harvest.ts#createHarvestWorkOrder`]
- **Bruise/stone.** Stone dockage applies at harvest (`stoneBruiseDockagePct × 1.5` for potato); bruise 2–10 from rock damage/delay is stamped on the lot and caps grade at 10/25. [source-verified `crop-completion-harvest.ts`, `harvest.ts#harvestToInventory`]
- **Cure/cellar.** `store_root_crop` records actual temperature/RH and clamp condition; Night applies per-30-day loss and rot. Warm/wet holding is reachable. There is no cure step to skip. [source-verified `storage.ts`, `crop-quality.ts#advanceStoredCropQuality`]
- **Buyer rejection.** Only the contract gate is a hard sale refusal for potato. The published potato outlet matrix is advisory only (F7). [source-verified `market-sale-paths.ts#settledLotPriceCents`, `markets-specialty.ts`]

## Gaps

- The zoned crop path (used by the opening field) never computes potato blight pressure or supplies pest/water/nutrient quality to zone ticks, and zoned harvest omits bruise/stone dockage (F1).
- A mature, unharvested potato never rots in the ground and is exempt from frost (F10).
- Curing cannot be "skipped" as a distinct process (F12).
