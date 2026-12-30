# Gate 4 — Propagating

**Gate result: Partially functional (source-verified).** Every degradation carrier has a
persisted identity and most reach the bin, dryer, cooler, ration, buyer, elevator and
donation paths. Three propagation breaks are verified.

## Complete trace tuple

| Component | Source |
|---|---|
| Public tool/action | `store_grain`, `manage_storage`, `dry_batch`, `aerate`, `settle_elevator`, `haul_load`, `sell_spot`, `sell_direct`, `sell_product`, `sell_forage`, `process_harvest_lot`, `manage_livestock`, `manage_bees`, `manage_dairy`, `harvest_fish_pond`, `donate_product`, `trade_with_neighbour` |
| Registration / availability | `registry.ts` groups + `availableToolsForState` phase/domain filters |
| Handler | `registry/storage.ts`, `registry/logistics.ts`, `registry/markets-tool-sell-spot.ts`, `registry/market-channels.ts`, `registry/markets.ts`, `registry/markets-specialty.ts`, `registry/community.ts`, `tools/livestock/*`, `registry/crop-animal-expansion.ts` |
| Engine mutation | `drying.ts#effectiveGradeForLot`; `food-safety.ts#lotConsumptionBlock`/`#sharedOutletLotBlock`; `community.ts#donationOutletDecision`/`#neighbourSaleBlock`; `livestock-sale-gate.ts#lotFoodSafetyBlock`; `market-sale-paths.ts#bushelOnlyLotBlock`/`#settleLotPriceCents`; `specialty-contracts.ts#contaminationDowngrade` |
| Scheduler / Night caller | `createMarketSystem` (grain shrink/grade/co-storage), `createLivestockSystem` (herd + milk), `createAgronomySystem`/`createLaborSystem` (produce/forage/post-harvest), `createApiarySystem` |
| Persisted state | `InventoryLotState.id`, `grade`, `quarantined`, `lotHoldUntilTick`, `residueTestResult`, `refusalReason`, `sourceHerdId`/`origin.herdId`, `sourcePondId`, `storageStructureId`, `storageQuality`; `HerdState.tankTempC`, `pickupMisses`; `ForageLotRecord.inventoryLotId` |
| Observation / alert | `buildObservation` storage slice, `postharvestAlerts`, `forageFeedSafetyAlerts`, `flowerCoolerAlerts`, `fishOutletRefusalAlerts`, `grainStorageRiskReadout` |
| Recovery action | `dry_batch`, `aerate`, `clean_bin`, `sample_lot`, `process_harvest_lot`, `dispose_*` |
| Buyer / disposal gate | `assertLotSaleable`, `effectiveGradeForLot`, `lotConsumptionBlock`, `sharedOutletLotBlock`, `milkOutletBlock`, `bushelOnlyLotBlock`, `fishLienSaleGuard`, `lotFoodSafetyBlock` |
| Ledger / NAV | `postLedgerEntry`/`postOnceKeyedLedgerEntry`, `elevatorSettlementTicketId`, `computeNav`, `forcedLiquidationNav` |
| Evidence class | `source-verified` |

## Verified propagation hops

| Carrier | Reader | Effect |
|---|---|---|
| `wetHoldingHours`/`moisturePct`/`grainTemperatureC` | `mycotoxinRiskIndex`, `effectiveGradeForLot` | Spot/elevator/direct grade `sample`; price dock |
| `storageStructureId` + `structure.condition` | `binPrepSpoilageMultiplier`, `failedStorageSpoilageFactor`, `flowerCoolerSpoilageFactor` | Per-bin moisture/heat/flower-spoilage pricing; the lot is attributed to the structure it occupies |
| `coStoredMateRiskIndexes` | `effectiveGradeForLot` | Neighbour bin risk uplifts a clean lot |
| `moisturePct`/`storageId`/`combustionRiskPct` | `advanceForageNight`, `forageLotSaleBlockReason`, `forageAlerts` | Spoilage and combustion spread to ration/feed and sale refusal |
| `storageQuality.storageLossPct`/`chillingPct`/`bruisePct` | `effectiveGradeForLot`, `postharvestProduceGrade` | Produce grade/price downgrade |
| `storageQuality.flowerQuality` + cooler binding | `flowerLotCoolingGate`, `persistedFlowerSaleGrade` | Florist settlement at degraded grade or cull |
| `lotHoldUntilTick` / colony `honeyWithdrawalUntilTick` | `lotHoldActive`, `apiarySaleBlocked` | Honey refusal at sale, donation, neighbour |
| Pond health snapshot → `grade` | `fishLotConsumptionBlock` + `FISH_GRADE_MULTIPLIER` | Fish price downgrade, dead-fish refusal |
| `quarantined`/`grade`/`residueTestResult`/`refusalReason` | `lotGradeHoldQuarantineBlock` + `sharedOutletLotBlock` | Cross-outlet parity for held/unsound lots |

## Verified propagation breaks

1. **F-01 (High).** The live `effectiveGradeForLot` mycotoxin/bruise/chilling ceiling is
   propagated to spot/elevator/direct/specialty, but not to the donation
   (`community.ts#donationOutletDecision`), neighbour (`community.ts#neighbourSaleBlock`),
   feed-diversion, salvage, insurance or collateral gates. Those gates consume only
   `lotGradeHoldQuarantineBlock`, which reads the persisted `grade`/`refusalReason` and
   never recomputes the risk ceiling. A high-risk `US No. 1` grain lot that spot grades
   `sample` can be donated/neighbour-traded and is not written down by
   `scoring.ts#refusedLotNavHaircutCents`.
2. **F-02 (High).** Manual egg collection writes `quarantined`/`hazardAssay` but not
   `eggContaminationPct`, so the contamination carrier does not propagate: the
   `contaminatedEggLots`/`eggLotContaminationShare` reader stays 0, the dedicated cure
   refuses the lot, and the gate falls through to the generic `sample_lot` block.
3. **F-04 (Low).** `InventoryLotState.sourcePondId` is written by `harvestFishPond` but no
   reader resolves a fish lot back to its pond; pond-health propagation after harvest is
   therefore aborted by design (grade frozen at harvest).

## Soup path (feed / ration)

- `waste-system.ts#isUnsafeForageLot` and `#unsafeForageConsumptionBlock` project a
  persisted unsafe forage flag (unsound grade, ≥ severe baling moisture, or
  `foragePriceFactor <= UNSAFE_FORAGE_PRICE_FACTOR_FLOOR`) through
  `lotConsumptionBlock(..., { requireTraceability: false })`, and
  `observe-alerts.ts#forageFeedSafetyAlerts` surfaces the same block for any
  `forage`/`hay`/`silage`/`ration` lot. Unsafe forage therefore reaches the ration and
  waste outlets with the same block code.
