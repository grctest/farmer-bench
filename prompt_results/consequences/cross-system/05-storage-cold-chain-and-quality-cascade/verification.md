# Verification - storage, cold chain and quality cascade

## Evidence base read

**Prompt and committed artifacts (committed-artifact):**

- `prompts/consequences/cross-system/05-storage-cold-chain-and-quality-cascade.md` (all 133 lines).
- `lat.md/architecture.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` in full; targeted reads/greps of `lat.md/crop-operations.md`, `lat.md/precision-agronomy.md`, `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/tools.md`, `lat.md/machinery-labor.md`, `lat.md/compliance-trade.md`, `lat.md/crops.md`.
- Root `README.md` (38 lines) and `CHANGELOG.md` (188 lines). The changelog records that the verification wave re-checked "hive sale gates, the Varroa treatment window ... the calibrated winter ration authority and Night-only honey storage", which is consistent with the source read here.

**Source read this session (source-verified):**

- State: `src/farmbench/engine/state/storage-state.ts` (full, 285 lines); `state/herd-state.ts` (targeted).
- Grain/storage: `engine/drying.ts` (380-2284 in slices); `engine/storage-logistics.ts` (270-1310 in slices); `engine/market-system.ts` (470-864, 1124-1243); `engine/elevator.ts` (1160-1379); `engine/crop-haul.ts` (520-564); `engine/bin-entry.ts` (targeted).
- Crop quality/post-harvest: `engine/crop-quality.ts` (681-1639); `engine/postharvest.ts` (1-200, 490-869); `engine/agronomy.ts` (2165-2219).
- Forage: `engine/forage.ts` (315-374, 700-1249, 1660-1737); `engine/forage-constants.ts` (full); `engine/harvest.ts` (560-639); `engine/harvest-moisture.ts` (400-438).
- Dairy: `engine/dairy-operations.ts` (180-244, 600-989, 1136-1165); `engine/livestock-tick.ts` (1395-1679); `engine/livestock.ts` (650-799); `tools/registry/animal-care.ts` (targeted).
- Eggs/species: `engine/species-husbandry.ts` (400-459, 880-1119); `engine/automation-effects.ts` (255-334); `engine/waste-system.ts` (740-799, 970-1059).
- Flowers/infrastructure: `engine/infrastructure-assets.ts` (1180-1259, 3355-3386); `engine/crop-completion.ts` (1440-1559); `engine/flower-enterprise.ts` (55-124); `tools/registry/storage.ts` (110-290, 1120-1709, 1750-1909, 2320-2819, 3115-3244).
- Honey: `engine/apiary-quality.ts` (300-479, 700-819); `engine/bees-winter-storage.ts` (60-145); `engine/bees.ts` (1450-1539); `tools/livestock/registry-apiary-harvest.ts` (1-90); `tools/livestock/registry-livestock-bees-storage.ts` (20-99).
- Fish: `engine/animal-enterprises.ts` (1380-1655); `engine/lender.ts` (880-999).
- Food safety/sale: `engine/food-safety.ts` (420-1080); `engine/market-sale-paths.ts` (full); `engine/grade-discounts.ts` (full); `engine/specialty-contracts.ts` (160-399); `engine/markets.ts` (690-819, 843-922); `tools/registry/market-channels.ts` (655-684, 760-989); `tools/registry/logistics.ts` (1400-2069); `tools/livestock/registry-livestock-sales.ts` (900-1019, 1420-1649).
- Community: `engine/community.ts` (240-459); `tools/registry/community.ts` (881-1109, 1415-1504).
- Observation: `engine/observe-alerts.ts` (1835-1894, 2440-2819, 4400-4489, 4645-4704); `engine/observe-views.ts` (5015-5179); `engine/observe.ts` (grep for `buildObservation`, `AlertObservation`).
- Registry/validation: `tools/registry.ts` (1-130, 1040-1099); `runner/tool-validation.ts` (full).
- Clock/tick/NAV: `engine/clock.ts` (90-141); `engine/tick.ts` (20-59); `engine/scoring.ts` (720-799, 1020-1139); `engine/ledger.ts` (grep of `postLedgerEntry`/`assertLedgerBalanced`).

## Symbol existence checks

Every load-bearing source symbol cited in the findings and gate tables was resolved in current source. Prompt anchors that resolve but with a nuance:

- `src/farmbench/engine/forage.ts#baleForage` exists but is **not exported** (private, called internally at line 1369). The public path is the `manage_forage` bale action.
- `src/farmbench/engine/state/storage-state.ts#InventoryLotState.sourceHerdId` exists, but egg lots persist provenance under `origin.herdId` (the collect writer at `species-husbandry.ts` lines 438-442), and `lotSourceHerdIds` reads both.
- `src/farmbench/engine/state/herd-state.ts#HerdState.pickupMisses` exists as a schema field but has **no writer** (F-05-07).
- `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` exists as an overloaded exported function (line 4562).
- `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk` and its proposal `#SILO_HEATING_EVENT_PROPOSAL` exist; the proposal is explicitly not wired into `events.ts` and was not counted as an implemented consequence.
- All of `safeStorageMoisture`, `wetBinSpoilageBu`, `grainNightShrinkLoss`, `mycotoxinRiskIndex`, `effectiveGradeForLot`, `clearWetClockIfDry`, `estimateDrying`, `dryGrainLot`, `aerateGrainLot`, `binEntryAllowed`, `preSaleStorageRiskView`, `storageValueCents`, `advanceWetHoldingClocks`, `storageAirForDay`, `storageCapacityAvailable`, `storageOverflowBu`, `storageCapacityWorkOrderBlock`, `storageToolEntries`, `produceHoldingProfileForCrop`, `produceHoldingLoss`, `advanceStoredCropQuality`, `postharvestProduceGrade`, `processHarvestLot`, `advancePostharvestNight`, `POSTHARVEST_GRADED_SHELF_LIFE_DAYS`, `advanceForageNight`, `forageAlerts`, `FORAGE_STORAGE`, `FORAGE_STORAGE_CAPACITY_KG`, `dairyTankTick`, `tankDumpNotice`, `milkGrade`, `TANK_TEMP_SAFE_MAX_C`, `milkSccDiscountFactor`, `advanceHoneyStorage`, `apiaryStorageQuality`, `honeyGrade`, `apiarySaleBlocked`, `honeyLotHoldUntilTick`, `flowerCoolerSpoilageFactor`, `flowerCoolingGate`, `flowerCoolerCapacityGate`, `bushelOnlyLotBlock`, `NON_BUSHEL_LOT_CODE`, `fishPondStatus`, `fishGrade`, `fishProvisionalPrice`, `fishLienSaleGuard`, `lotConsumptionBlock`, `UNSOUND_LOT_GRADES`, `lotHoldActive`, `SharedConsumptionOutlet`, `sharedOutletLotBlock`, `contaminationDowngrade`, `failedLotPriceCents`, `gradeDiscountFromPriceCents`, `elevatorSettlementTicketId`, `postLedgerEntry`, `CALLER_ATTESTATION_ARG_KEYS`, `callerAttestationIgnoredArgs`, `resetFoodBankIntake`, `postharvestAlerts`, `buildObservation`, `resolveDonationLot`, `computeNav`, `forcedLiquidationNav` resolve in current source.

## Caller-chain checks

- `TOOL_REGISTRY`/`availableToolsForState` -> `tool.invoke` is the only handler entry; `validateToolArgs` runs before any handler (`src/farmbench/runner/tool-validation.ts#validateToolArgs`).
- Night writers are reached from `CANONICAL_SYSTEM_ORDER` systems: markets (`createMarketSystem`), agronomy (`createAgronomySystem`), livestock (`advanceHerdForTick` via `updateLivestock`), apiary (`createApiarySystem`), aquaculture (`advanceAquacultureNight`), labor (`createLaborSystem`).
- Buyer gates are reached from live handlers: `settle_elevator`, `sell_spot`, `sell_forage`, `sell_direct`, `sell_product`, `sell_fish`, `donate`, `trade_with_neighbour`, insurance/salvage/collateral.
- Helpers without a live caller were treated as unimplemented: `SILO_HEATING_EVENT_PROPOSAL` (proposal), `HerdState.pickupMisses` (no writer), and `unsafeForageConsumptionBlock` outside the waste pass (feed callers do not call it).

## Authorized probe evidence

**None.** No minimal fixed-seed public-dispatcher probe was authorized for this audit. No runtime call, hash or log is claimed.

## Replay and year-boundary assertions

- Clock rollover is `{yearIndex+1, day:1, phase:'morning'}` with no entity reset (`src/farmbench/engine/clock.ts#advancePhase`).
- Stored-lot aging uses absolute ordinals (`yearIndex*365 + day`) in `advanceStoredCropQuality`, `advancePostharvestNight`, `advanceForageNight`, `advanceSpeciesChoresNight` and `advanceHoneyStorage` (the last with the day-1 reset F-05-08).
- Bin-prep freshness is deliberately same-year (`binPrepStampMatchesYear`); a prep does not carry into a new year.
- Settlement replay keys: `elevatorSettlementTicketId` (`SETTLE-<workOrder>-<year>-<day>-<lot>`), dryer batch fee/fuel once keys, `contaminated-egg-disposal:<lot>`, `refused-lot-disposal:<lot>`, `postharvest-expired-disposal:<lot>`, `co-storage-isolation:<lot>:<year>:<day>`.
- Repeated-seed (2, 3) and 730-day runs are **not executed**; the assertions are source-derived only.

## Explicit non-re-probed statements

- No test, lint, typecheck, `lat check`, full check, dispatcher probe or model provider was run.
- No runtime-probed claim is made anywhere in these deliverables.
- No source, test, catalog, configuration, `lat.md/`, README or other prompt_results folder was modified; only the files in `prompt_results/consequences/cross-system/05-storage-cold-chain-and-quality-cascade/` were written.
- Determinism and termination are argued from bounded formulas and absolute ordinals, not observed.
