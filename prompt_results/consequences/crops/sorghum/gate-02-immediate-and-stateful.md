# Gate 2 — Immediate and stateful

**Verdict:** Fully functional for the state-mutation seam (source-verified). Every
omission produces a persisted mutation. The agricultural depth of that mutation is
scored in later gates.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | `plant_field`, `harvest_field`, `spray_field`, `fertilise_field`, `manage_storage`, `sell_spot`/`settle_elevator`, `terminate_crop` |
| Registration / availability | `TOOL_REGISTRY` (`tools/registry.ts:882`); planting/harvest phase `*`; sorghum in `CROP_IDS` (`catalog/schemas.ts:50`) |
| Handler | `registry-work-order-planting.ts` → `applyPlantCompletion` / `planZoneCommit`; `crop-completion-harvest.ts#applyHarvestCompletion`; `storage.ts` handlers; `logistics.ts` / `markets-tool-sell-spot.ts` |
| Engine mutation | Whole-field: `field.cropStand` (from `applyPlantCompletion`, `crop-completion.ts:785`). Zoned: `field.zones[].cropStand` (`plantZone`, `crop-zones.ts:503`; `commitZone`, `crop-zone-commit.ts:1115`). Harvest: `harvestToInventory` (`harvest.ts:828`) mints a lot. Tillage/waterlogging: `compactionUplift` (`soil-grading.ts:97`), `dailyDenitrificationLossKgHa` (`soil.ts:911`). Weed escape: `advanceWeedSeedbank` (`soil.ts:1263`). |
| Scheduler / Night caller | `agronomy.ts` daily quality/kill gates; `market-system.ts` Night shrink; `storage-logistics.ts#advanceWetHoldingClocks` |
| Persisted state | Stand: `cropId`, `plantingDay`, `gddTarget`, `gddAccrued`, `stage`, `cumulativeQuality`, `qualityHistory`, `waterStressKyStage`, `etDeficitFactor`, `infectionPressure`, `shatterPct`, `deathCause`. Field: `soil`, `weedSeedbank`, `compaction`, `cropQuality`. Inventory lot: `productId`, `moisturePct`, `grade`, `valueCents`, `wetHoldingHours`, `storageQuality`. |
| Observation / alert | `get_field_status`, `get_inventory`, `get_soil_report`, `buildObservation`; alerts `crop:water_stress`, `crop:frost`, `crop:standing_shatter`, `WET_HOLDING_LIMIT`, `SILO_HEATING` |
| Recovery action | `terminate_crop`, `replant`, `dry_batch`/`aerate`, `spray_field`, `plant_field` |
| Buyer/disposal gate | `settledLotPriceCents`, `assertLotSaleable`, `elevatorMoistureDisposition` |
| Ledger/NAV | `postLedgerEntry`; `computeNav`; `assertStateInvariants` |
| Symbols | `applyCropWorkOrderCompletion` (`crop-completion.ts:1743`), `advanceZoneTick` (`crop-zones.ts:708`), `harvestToInventory` (`harvest.ts:828`), `grainNightShrinkLoss` (`drying.ts:803`) |
| Evidence class | source-verified; no runtime probe |

## First persisted mutation by trigger

| Trigger | First persisted mutation |
|---|---|
| Jul 5 planting | `cropStand` or `zones[].cropStand` written with `gddTarget 1300`, low `plantingFitness`; `fieldHistory` gets a planting row |
| Frost night after maturity stall | `stand.stage = 'failed'`, `deathCause = 'frost'`, `cumulativeQuality ≤ 0.02` (`agronomy.ts` failedStand branch) |
| Drought (whole-field) | `stand.waterStressKyStage = 'overall'` and `stand.etDeficitFactor < 1`; geometric `cumulativeQuality` drops |
| Drought (zoned, default) | only `qualityHistory[].waterQuality` drops through waterlogging; no Ky mutation (**F-01**) |
| Heat > 38 °C at flowering | `stand.floweringHotDays` increments, `thermalQuality` drops, `cumulativeQuality` falls |
| Wet harvest | `lot.moisturePct` persists (20–26 %), `lot.grade = 'high moisture'`, `wetHoldingHours` stamped |
| Damp bin Night | `storageQuality.storageLossPct` / `storageLossPct` rises, `grade` ladder steps down (1.5× for `storage_sensitive`), `siloHeatingRisk` stamped |
| Never harvest | `stand.shatterPct` accrues; field remains occupied |
| Skip N (100 lb/ac reference) | soil pool debit at `applyCropNutrientUptake`; `nitrogenStressFactor` lowers daily quality |
