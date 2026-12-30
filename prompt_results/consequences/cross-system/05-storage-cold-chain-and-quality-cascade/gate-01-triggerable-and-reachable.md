# Gate 1 — Triggerable and reachable

**Gate result: Passes (source-verified).** Every storage/cold-chain failure in the
prompt's matrix can be created through a registered public tool or a Night path.

## Complete trace tuple

| Component | Source |
|---|---|
| Public tool/action and schema | `manage_storage` actions `enter_bin`/`dry_batch`/`aerate`/`hold_flowers`/`protect_clamp`/`clean_bin`/`bait`/`refuel_dryer` (`src/farmbench/tools/registry/storage.ts#storageToolEntries`, order 25); `store_grain` (26); `store_root_crop` (26.5); `hold_produce`; `configure_root_store`; `manage_forage` (`registry-work-order-forage.ts#forageToolEntries`, 24.85); `process_harvest_lot` (`registry/crop-animal-expansion.ts`, order 142); `manage_livestock action=collect` (`tools/livestock/livestock.ts#livestockToolEntries`, order 81); `manage_bees` (`tools/livestock/apiary.ts`, order 82); `manage_dairy` (`registry/animal-care.ts` line 1970); `sell_product`; `sell_spot`; `sell_direct`; `settle_elevator`; `haul_load`; `schedule_delivery` |
| Registration / availability | `TOOL_REGISTRY` assembled in `src/farmbench/tools/registry.ts` from `storageToolEntries`, `forageToolEntries`, `cropAnimalExpansionToolEntries`, `livestockToolEntries`, `marketsToolEntries`, `marketChannelsToolEntries`, `logisticsToolEntries`; `availableToolsForState` filters by phase/domain/state; `manage_livestock` requires `hasDomain(state, 'livestock')` |
| Handler | `registry/storage.ts#dryBatch`, `#aerateStorage`, `#store_grain`/`#store_root_crop`; `registry-work-order-forage.ts` (`schedule`/`bale`); `registry/crop-animal-expansion.ts#process_harvest_lot`; `tools/livestock/registry-livestock.ts#collectLivestock`; `tools/livestock/registry-apiary-harvest.ts` (honey harvest) |
| Engine mutation | `drying.ts#wetHoldingClockAtHarvest`/`#withWetHoldingClockAtHarvest` (harvest), `#dryGrainLot`, `#aerateGrainLot`; `crop-quality.ts#advanceStoredCropQuality`; `forage.ts#baleForage`/`#advanceForageNight`; `postharvest.ts#processHarvestLot`; `dairy-operations.ts#dairyTankTick`/`#tankDumpShare`; `food-safety.ts#eggLotContaminationShare` |
| Scheduler / Night caller | `systems.ts` registers `createMarketSystem` (grain shrink, wet clocks, silo heating, co-storage stamps, `ageStoredGrainGradesNight`), `createAgronomySystem` (`advanceStoredCropQuality`), `createLaborSystem` (`advancePostharvestNight`, `advanceForageNight`), `createLivestockSystem` (herd tick, tank tick, pickup misses), `createApiarySystem` (honey storage), `createSchedulerSystem` |
| Persisted state | `InventoryLotState.wetHoldingHours`/`wetHoldingLimitHours`/`moisturePct`/`grainTemperatureC`/`grade`/`storageQuality`; `StructureState.condition`; `ForageLotRecord.moisturePct`/`combustionRiskPct`; `HerdState.tankTempC`/`pickupMisses`; `InventoryStorageQualityState` (`storageLossPct`, `chillingPct`, `flowerQuality`, `eggContaminationPct`) |
| Observation / alert | `observe-views-slices.ts#grainStorageRiskReadout`; `observe-alerts.ts#postharvestAlerts`, `#forageFeedSafetyAlerts`, `#flowerCoolerAlerts`, `#fishOutletRefusalAlerts`; `forage.ts#forageAlerts`; `observe.ts#buildObservation` |
| Recovery action | `manage_storage action=dry_batch`/`aerate`/`clean_bin`/`bait`; `repair_infrastructure_asset`; `repair_structure`; `process_harvest_lot`; `dispose_refused_lot`/`dispose_contaminated_eggs`; `sell_forage` |
| Buyer / disposal gate | `elevator.ts#assertLotSaleable`; `food-safety.ts#lotConsumptionBlock`; `market-sale-paths.ts#bushelOnlyLotBlock`; `dairy-operations.ts#milkOutletBlock` |
| Ledger / NAV settlement | `ledger.ts#postLedgerEntry`/`#postOnceKeyedLedgerEntry`; `scoring.ts#computeNav`/`#forcedLiquidationNav`; `elevator.ts#elevatorSettlementTicketId` |
| Evidence class | `source-verified` |

## Reachability per product

- **Grain:** harvest completion writes the wet clock (`crop-quality`/`crop-zone-commit`
  → `settlement.wetHolding` → `withWetHoldingClockAtHarvest`); `store_grain` bins it;
  `manage_storage dry_batch` / `aerate` are reachable whenever the lot carries
  `moisturePct` above target. Night shrink runs from `createMarketSystem`.
- **Milk:** `manage_livestock action=collect` and `manage_dairy`; Night `dairyTankTick`
  warms the tank while a cooler failure is active.
- **Eggs:** `manage_livestock action=collect product=eggs`; floor-egg contamination is
  produced by the layer herd state (`floorEggContaminated`).
- **Forage:** `manage_forage` mow/rake/bale work orders → `baleForage`.
- **Produce:** `hold_produce`, `process_harvest_lot`, `store_root_crop`.
- **Flowers:** `manage_storage action=hold_flowers`, `process_harvest_lot` (`flower_grading`).
- **Honey:** `manage_bees` harvest extracts a lot with a persisted grade and hold tick.
- **Fish:** `harvest_fish_pond` after a stocked pond; `sell_product product=fish`.
- **Cross-outlet:** `donate_product`, `trade_with_neighbour`, `sell_spot`, `sell_direct`,
  `settle_elevator`, `sell_product` all registered.

## Where the gate is weak

No unreachable product failure was found. The trigger is reachable for all products; the
defects documented in Gate 8, Gate 4, Gate 5 and `findings-and-fixes.md` concern the
reader/parity side, not reachability.
