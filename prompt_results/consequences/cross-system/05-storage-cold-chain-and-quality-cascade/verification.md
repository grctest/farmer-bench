# Verification

Source-derived re-verification on 2026-12-28 against the current `src/` and `lat.md/`
tree. **No runtime probe was run.** No test, lint, typecheck, `lat check`, full check or
live provider was executed. Only read-only shell inspection (`rg`, `sed`, `ls`) was used.

## Source symbol anchors (prompt section 2/3 + additional checks)

All prompt-cited symbols resolve in the current tree. `#` marks an internal (non-exported)
helper that is reachable through a public tool/handler.

| Anchor | File | Symbol | Notes |
|---|---|---|---|
| `state/storage-state.ts#InventoryLotState` | yes | yes | exported interface, 174 occurrences |
| `drying.ts#safeStorageMoisture` | yes | yes | exported |
| `drying.ts#estimateDrying` | yes | yes | exported |
| `drying.ts#wetBinSpoilageBu` | yes | yes | exported |
| `drying.ts#grainNightShrinkLoss` | yes | yes | exported |
| `drying.ts#mycotoxinRiskIndex` | yes | yes | exported |
| `drying.ts#effectiveGradeForLot` | yes | yes | exported |
| `drying.ts#dryGrainLot` | yes | yes | exported |
| `drying.ts#preSaleStorageRiskView` | yes | yes | exported |
| `drying.ts#storageValueCents` | yes | yes | exported |
| `drying.ts#aerateGrainLot` | yes | yes | exported |
| `drying.ts#binEntryAllowed` | yes | yes | exported |
| `drying.ts#clearWetClockIfDry` | yes | yes | exported |
| `storage-logistics.ts#storageAirForDay` | yes | yes | exported |
| `storage-logistics.ts#storageCapacityAvailable` | yes | yes | exported |
| `storage-logistics.ts#storageOverflowBu` | yes | yes | exported |
| `storage-logistics.ts#advanceWetHoldingClocks` | yes | yes | exported |
| `storage-logistics.ts#consumeInventoryQuantity` | yes | yes | exported |
| `tools/registry/storage.ts#storageCapacityWorkOrderBlock` | yes | yes | exported |
| `tools/registry/storage.ts#storageToolEntries` | yes | yes | exported |
| `drying.ts#wetHoldingClockAtHarvest` | yes | yes | exported |
| `drying.ts#withWetHoldingClockAtHarvest` | yes | yes | exported |
| `dairy-operations.ts#dairyTankTick` | yes | yes | exported |
| `dairy-operations.ts#tankDumpNotice` | yes | yes | exported |
| `dairy-operations.ts#milkGrade` | yes | yes | exported |
| `dairy-operations.ts#TANK_TEMP_SAFE_MAX_C` | yes | yes | exported const (4) |
| `dairy-operations.ts#milkSccDiscountFactor` | yes | yes | exported |
| `dairy-operations.ts#milkOutletBlock` | yes | yes | exported |
| `state/herd-state.ts#HerdState.pickupMisses` | yes | yes | field at line 185 |
| `food-safety.ts#lotConsumptionBlock` | yes | yes | exported |
| `food-safety.ts#UNSOUND_LOT_GRADES` | yes | yes | exported const |
| `food-safety.ts#lotHoldActive` | yes | yes | exported |
| `food-safety.ts#SharedConsumptionOutlet` | yes | yes | exported type |
| `food-safety.ts#sharedOutletLotBlock` | yes | yes | exported |
| `food-safety.ts#apiarySaleBlocked` | yes | yes | exported |
| `food-safety.ts#honeyLotHoldUntilTick` | yes | yes | exported |
| `food-safety.ts#lotGradeHoldQuarantineBlock` | yes | yes | exported |
| `food-safety.ts#disposeRefusedLot` | yes | yes | exported |
| `food-safety.ts#disposeContaminatedEggs` | yes | yes | exported |
| `food-safety.ts#eggLotContaminationShare` | yes | yes | exported |
| `forage-constants.ts#FORAGE_STORAGE` | yes | yes | exported const |
| `forage-constants.ts#FORAGE_STORAGE_CAPACITY_KG` | yes | yes | exported const |
| `forage.ts#advanceForageNight` | yes | yes | exported |
| `forage.ts#baleForage` | yes | yes | **internal** (non-exported) — reachable via `manage_forage` bale work order |
| `forage.ts#forageAlerts` | yes | yes | exported |
| `crop-quality.ts#produceHoldingProfileForCrop` | yes | yes | exported |
| `crop-quality.ts#produceHoldingLoss` | yes | yes | exported |
| `crop-quality.ts#advanceStoredCropQuality` | yes | yes | exported |
| `postharvest.ts#postharvestProduceGrade` | yes | yes | exported |
| `postharvest.ts#processHarvestLot` | yes | yes | exported |
| `postharvest.ts#advancePostharvestNight` | yes | yes | exported |
| `postharvest.ts#POSTHARVEST_GRADED_SHELF_LIFE_DAYS` | yes | yes | exported const (7) |
| `infrastructure-assets.ts#flowerCoolerSpoilageFactor` | yes | yes | exported |
| `infrastructure-assets.ts#flowerCoolingGate` | yes | yes | exported |
| `infrastructure-assets.ts#flowerCoolerCapacityGate` | yes | yes | exported |
| `market-sale-paths.ts#bushelOnlyLotBlock` | yes | yes | exported |
| `market-sale-paths.ts#NON_BUSHEL_LOT_CODE` | yes | yes | exported const |
| `market-sale-paths.ts#gradeDiscountFromPriceCents` | yes | yes | exported |
| `market-sale-paths.ts#wetLotSettlementAdjustment` | yes | yes | exported |
| `apiary-quality.ts#advanceHoneyStorage` | yes | yes | exported |
| `apiary-quality.ts#apiaryStorageQuality` | yes | yes | exported |
| `apiary-quality.ts#honeyGrade` | yes | yes | exported |
| `animal-enterprises.ts#fishPondStatus` | yes | yes | exported |
| `animal-enterprises.ts#fishGrade` | yes | yes | exported |
| `animal-enterprises.ts#fishProvisionalPrice` | yes | yes | exported |
| `animal-enterprises.ts#fishLotConsumptionBlock` | yes | yes | exported |
| `animal-enterprises.ts#sellFish` | yes | yes | exported |
| `lender.ts#fishLienSaleGuard` | yes | yes | exported |
| `livestock-sale-gate.ts#lotFoodSafetyBlock` | yes | yes | exported |
| `specialty-contracts.ts#contaminationDowngrade` | yes | yes | exported |
| `specialty-contracts.ts#failedLotPriceCents` | yes | yes | exported |
| `elevator.ts#elevatorSettlementTicketId` | yes | yes | exported |
| `elevator.ts#assertLotSaleable` | yes | yes | exported |
| `ledger.ts#postLedgerEntry` | yes | yes | exported |
| `runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS` | yes | yes | exported const |
| `runner/tool-validation.ts#callerAttestationIgnoredArgs` | yes | yes | exported |
| `community.ts#resolveDonationLot` | yes | yes | exported |
| `community.ts#resetFoodBankIntake` | yes | yes | exported |
| `community.ts#donationOutletDecision` | yes | yes | exported |
| `community.ts#neighbourSaleBlock` | yes | yes | exported |
| `observe-alerts.ts#postharvestAlerts` | yes | yes | exported |
| `observe-alerts.ts#noticeEnablingTool` | yes | yes | exported |
| `observe-alerts.ts#fishOutletRefusalAlerts` | yes | yes | exported |
| `observe-alerts.ts#forageFeedSafetyAlerts` | yes | yes | exported |
| `observe-alerts.ts#flowerCoolerAlerts` | yes | yes | exported |
| `observe.ts#buildObservation` | yes | yes | exported |
| `scoring.ts#computeNav` | yes | yes | exported |
| `scoring.ts#forcedLiquidationNav` | yes | yes | exported |
| `scoring.ts#refusedLotNavHaircutCents` | yes | yes | internal |

## Cited source files

All cited files present: `animal-enterprises.ts`, `apiary-quality.ts`, `community.ts`,
`crop-quality.ts`, `dairy-operations.ts`, `drying.ts`, `elevator.ts`, `food-safety.ts`,
`forage-constants.ts`, `forage.ts`, `infrastructure-assets.ts`, `ledger.ts`, `lender.ts`,
`livestock-sale-gate.ts`, `market-sale-paths.ts`, `observe-alerts.ts`, `observe.ts`,
`postharvest.ts`, `scoring.ts`, `specialty-contracts.ts`, `state/herd-state.ts`,
`state/storage-state.ts`, `storage-logistics.ts`, `runner/tool-validation.ts`,
`tools/registry/storage.ts`, `tools/registry/logistics.ts`,
`tools/registry/market-channels.ts`, `tools/registry/markets-tool-sell-spot.ts`,
`tools/registry/markets.ts`, `tools/registry/markets-specialty.ts`,
`tools/registry/community.ts`, `engine/market-system.ts`, `engine/agronomy.ts`,
`engine/labor-system.ts`, `engine/systems.ts`, `engine/clock.ts`, `engine/systems.ts`.

## Caller / reader checks (source-grep assertions)

- `effectiveGradeForLot` is called from: `market-channels.ts` (marketChannels direct),
  `logistics.ts` (`settle_elevator`), `markets.ts` (`sell_product`), `market-system.ts`
  and `markets-tool-sell-spot.ts` (`settlementGradeCapForLot`).
- `effectiveGradeForLot` has **0** occurrences in `community.ts`, `food-safety.ts`,
  `insurance.ts`, `lender.ts`, `water-rights.ts` — the basis of F-01.
- `eggContaminationPct` has only one writer in `src/` (`automation-effects.ts`), not the
  manual `collectLivestock` path — the basis of F-02.
- `sourcePondId` has only a writer (`harvestFishPond`) and a type declaration; 0 readers
  — the basis of F-04.
- `productExpiryDay` has no writer in `src/` (only the `nutrient-timing` reader).
- `advanceStoredCropQuality` is called in `agronomy.ts` Night and guarded against a
  second root-lot decay in `market-system.ts`; `advanceForageNight` and
  `advancePostharvestNight` are called from `labor-system.ts` Night; `applyCoStoredRiskIndexesNight`
  and `ageStoredGrainGradesNight` from `market-system.ts` Night; `dairyTankTick` and
  `tankDumpNotice` from `livestock-tick.ts`.
- `bushelOnlyLotBlock` is referenced by `assertLotSaleable` (`elevator.ts`),
  `dryGrainLot`/`aerateGrainLot`, `sharedOutletLotBlock` (via `BUSHEL_SETTLING_OUTLETS`),
  `community.ts#donationOutletDecision` (`enforceBushelOnly: true`) and
  `flowerCoolerAlerts`.
- `fishLienSaleGuard` is called in `animal-enterprises.ts#sellFish` and
  `tools/registry/crop-animal-expansion.ts`.

## Replay and year-boundary assertions (source-derived, not run)

- **Replay:** re-running `dry_batch` with the same derived `batchId` hits
  `hasLedgerOnceKey(dryerBatchOnceKey(...))` and returns `replayed: true`; re-running
  `settle_elevator` with the same lot or the returned receipt id hits
  `replayed !== undefined` and returns `ALREADY_SETTLED` before lookup. `consumeInventoryQuantity`
  preserves the remaining lot's grade/hold fields.
- **Year boundary:** `clock.ts#advancePhase` / `clockAtTick` changes only
  `{yearIndex, day, phase, ticks}`; no inventory reset. All day arithmetic in the
  storage cascade uses absolute ordinals (`yearIndex * 365 + day`), so wet clocks,
  `storageLossPct`, `flowerQuality`/`lastFlowerDecayOrdinal`, `gradedSpoiled` and holds
  carry from day 365 into year 1 unchanged.
- **Determinism:** every stochastic storage outcome is a `uniform(seed, domain, day, id,
  index)` draw; the same seed/day/id reproduces the same value.
- **Horizon:** `clockAtTick` supports `yearIndex` > 0; a 730-day horizon is structurally
  supported (not run).

## Explicit non-re-probed statements

- No fixed-seed public-dispatcher probe (seed 1/2/3) was authorized or executed.
- No 365-day or 730-day run was executed.
- No tests, lint, typecheck, `lat check` or full checks were executed.
- No live providers were used.
- Every "verdict" in this folder is source-derived; economic results are **Not re-probed**.

## Commands used (read-only)

- `rg -n` over `src/farmbench/**` for each cited symbol and caller set.
- `sed -n` windows to read the definitions and Night callers.
- `cat lat.md/*.md` / `rg` over `lat.md/` for the implementation map.
- `git log --oneline` (via `git -c safe.directory=...`) to confirm the current tree.
