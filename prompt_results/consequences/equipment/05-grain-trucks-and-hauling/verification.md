# Verification - grain trucks and hauling

Run identity: seed 1, standard (`realism_v1`), full observability, baseline,
standard difficulty, pragmatist, 365 days; 730-day and zoned rows assessed from
source. No runtime probe.

## Source-derived checks performed

- Catalog: `src/farmbench/catalog/data/equipment.json` - `grain_truck_25t` and
  `grain_truck_second` both carry `haul`/`unload_grain`/`transport_machine`,
  `payload_tons: 25`, `fuel_l_per_km: 0.35`, `fuel_capacity_l: 300`, 80 kph,
  7-day lead; only `grain_truck_25t` is in `starting_fleet` (condition 60,
  6,500 h, resale anchor 2,200,000c).
- Opening state: `src/farmbench/engine/scenario.ts#buildStartingState` maps
  `starting_fleet` to machines with catalog ids as both `machineId` and
  `equipmentId`, capacity from `fuelCapacityFor`, full-condition basis from the
  condition-adjusted anchor, and recomputed resale.
- Load gate: `src/farmbench/engine/crop-haul.ts#haulLoadGate` - payload from
  `payload_tons`, GVW 80,000 lb, 3 axles, spring-frost axle limit from
  `src/farmbench/engine/calibrated-livestock.ts#axleLimitLb` (15,000 lb in months
  2-4); all conversions use `DEFAULT_BUSHEL_WEIGHT_LB` (56).
- Activation gate: `src/farmbench/tools/registry-work-order-activation.ts` -
  CDL, spring axle, then `haulComplianceVerdict` (GVW, axle, catalog payload).
- Receipt/settlement: `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder`,
  `#hasHaulReceipt`, `#haulReceiptLotId`; `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId`,
  `#persistElevatorSettlement`, `#settlementCashReconciliation`; settlement in
  `src/farmbench/tools/registry/logistics.ts#settle_elevator`.
- Truck capacity: `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`
  (serviceable `grain_truck*` only), `#truckDoubleBookingRefusal`,
  `#TRUCK_DOUBLE_BOOKING_CODE`; enforced in
  `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`.
- Fuel/wear/fire: `src/farmbench/engine/machinery-system.ts#roadHaulBurnL`,
  `#chargedRoadKm`, `#applyMachineOdometer`, `#rollMachineFireIgnition`,
  `#settleMachineFireLoss`, `#settleMachineSpills`;
  `src/farmbench/engine/machinery.ts#applyMachineWear`, `#breakdownHazard`,
  `#machineGrounded`, `#machineWorkRateFactor`, `#machineHoursUntilService`,
  `#machineServiceOverdue`, `#fuelBurnAgainstReserve`, `#FUEL_TANK_RESERVE_L`,
  `#coldStartFailureRisk`, `#machineColdExposureLossPct`.
- Calibration/repair/sale: `src/farmbench/engine/calibration.ts#calibrationOverdue`,
  `#tyreFuelUpliftPct`, `#calibrationFuelUpliftPct`;
  `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`;
  `src/farmbench/engine/machinery.ts#repairMachine`, `#repairQuoteCents`,
  `#repairPartsDelayDays`, `#repairDowntimeDays`, `#machineSaleQuoteCents`,
  `#auctionSettlement`; `src/farmbench/engine/shop.ts#openRepairJob`,
  `#completeRepairJob`.
- Lot provenance/quality: `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`,
  `#storedQuantityInStructure`, `#advanceWetHoldingClocks`;
  `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `#mycotoxinRiskIndex`;
  `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`;
  `src/farmbench/engine/finance.ts#recordCustomWorkSale`.
- Settlement/NAV: `src/farmbench/engine/ledger.ts#postLedgerEntry`;
  `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`,
  `#scoreFarmRun` (machinery bucket = persisted `resaleValueCents`).
- Dead-seam checks: no caller in `src/farmbench/**` for `recordMachineSpill`,
  `containMachineSpill`, `machineSpillObservation`, `recordHaulSpill`,
  `containHaulSpill`, `haulSpillContained`, `recordTrailerBedCleanout`,
  `stampMachineFuelQuality` or `tyreFuelUpliftPct`; no registered tool named
  `clean_trailer_bed`.

## Authorized probes

None. No probe was authorized, so no public-dispatcher call was made and no
hashes or probe artifacts are recorded.

## Replay / year-boundary assertions (source-derived)

- Haul receipt id `L-<order.id>-ELEV` is deterministic and `hasHaulReceipt`
  short-circuits both completion hooks; no second lot, ticket or handling-fee
  posting for one order.
- Elevator settlement id `SETTLE-<workOrderId>-<year>-<day>-<lotId>` plus the
  persisted `elevator.settlements` replay guard returns `ALREADY_SETTLED` for a
  retry naming the lot or echoing the ticket id, before lot lookup.
- Ticket net is reconciled to posted cash; a variance fails closed with
  `SETTLEMENT_RECONCILIATION_FAILED` and unchanged state.
- Repair, fire, dryer, spill and fuel-leak postings use once keys checked before
  writes; a retry across hooks cannot double-post.
- Year rollover is a pure clock transition (`src/farmbench/engine/clock.ts#advancePhase`);
  no machinery/inventory/standing reset writer was found, and year-scoped stamps
  (lay-up, leases, delivery `dueYearIndex`) use absolute-day comparisons.
- One durability exception: the completion-side delivery-booking removal
  (`crop-haul.ts#applyHaulWorkOrder`) is not keyed to the order that completed
  (F-05-07).

## Explicit non-re-probed statement

Runtime was **not** re-probed. No tests, lint, typecheck, `lat check`, full checks
or live model providers were run in this pass. Every behavioural statement is
source-verified (or marked historical/unverified); no runtime claim is made.
