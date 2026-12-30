# Gate 1 — Triggerable and reachable

**Verdict: Pass** (source-verified)

Evidence classes: all rows **source-verified** unless noted.

| Trace element | Value |
|---|---|
| Public tool / action | `plant_field` (for barley); `fertilise_field`; `harvest_field`; `manage_storage` actions `dry_batch`, `aerate`, `set_drying_temp`, `prep_bin`; `sell_spot`, `settle_elevator`, `settle_specialty_contract`; `terminate_crop`; `get_field_status`, `get_crop_guide`, `get_storage_status` |
| Schema / registration | defined in `src/farmbench/tools/registry/field-work.ts`, `storage.ts`, `markets*.ts`, `logistics.ts`, `markets-specialty.ts`; all in `TOOL_REGISTRY`; filtered by `availableToolsForState` (phase `'M/A/E'` for field work, storage and sale tools; reads on `'*'`) |
| Handler | `createPlantWorkOrder` (`registry-work-order-planting.ts`), `applyPlantCompletion` (`crop-completion.ts`), `applyHarvestCompletion` (`crop-completion-harvest.ts`), `applyFertilizerCompletion` (`crop-operations.ts`), `createHarvestWorkOrder` (`registry-work-order-harvest.ts`), `storageToolEntries` handlers, `settleElevatorWorkOrder` / `sellSpotLot` / `settleSpecialtyContract` |
| Engine mutation | `createCropStand`/`stageForStandGdd`/`advanceStandDayWithClimate`, `barleyProteinPctFromNitrogen`, `maltingBarleyQuality`, `harvestToInventory`, `advanceStoredCropQuality`, `binSpoilageLossBu`, `siloHeatingRisk`, `decayedGerminationPct` |
| Scheduler / Night caller | `createAgronomySystem` per-tick pass; `createMarketSystem` Night pass (`advanceWetHoldingClocks`, `grainNightShrinkLoss`, `siloHeatingLossBu`, `advanceStoredCropQuality` via agronomy sweep) |
| Persisted state | `field.cropStand`, `field.proteinInputs`, `field.fieldHistory`, `field.residueKgHa`, `inventory[].grade/moisturePct/germinationPct/donRiskPct/wetHoldingHours`, `elevator.settlements` |
| Observation / alert | `get_field_status`, `get_crop_guide`, `get_storage_status`; `WET_HOLDING_LIMIT`, `SILO_HEATING`, `storage:aeration:<lot>`, standing-shatter and replant alerts |
| Recovery action | `manage_storage` dry/aerate; `terminate_crop`; `plant_field` replant |
| Buyer / disposal gate | `cropQualityRefusal`, `effectiveGradeForLot`, `elevatorMoistureDisposition` / `assertLotSaleable`, `settledLotPriceCents` |
| Ledger / NAV | `postLedgerEntry`, `buildSettlementTicket`, `computeNav` |
| Exact symbol | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#availableToolsForState` |

The trigger surface is reachable: the malting flag is not a substitute for the settlement path. Each omission has a public route — late planting (`plant_field` after Apr 25), excess N (`fertilise_field`), skipped harvest (no `harvest_field` order), wet harvest and hot bin (`harvest_field` then `manage_storage`), and Fusarium (preceding cereal in `fieldHistory`, no head fungicide). All of these mutate persisted `field`/`inventory`/`workOrder` state on completion.
