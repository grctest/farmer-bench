# Findings and fixes

Ranked Critical, then High, Medium, Low.

## F-01 — High

- Finding: Truck/trailer/grain fire consequence has no verified live ignition caller for hauling. Wear/breakdown/cold paths exist, but no verified fire helper mutates truck/lot/worker/liability state on the haul path.
- Fix (exact file/symbol): `src/farmbench/engine/machinery.ts` or emergency-response (add haul fire-ignition caller) + wire to haul failure path
- Positive regression: Serviced truck on clear route hauls without fire.
- Negative regression: Inject trailer fault on `grain_truck_25t`; assert asset/lot/worker/liability mutation + loss posting + NAV drop once.

## F-02 — High

- Finding: Crash/spill containment, cleanup, reporting-threshold and road/water/soil spread chain for grain/fuel/hydraulic spills is partial: delay/breakdown state exists but no dedicated spill-release + containment + threshold object is persisted on the haul path.
- Fix (exact file/symbol): `src/farmbench/engine/crop-haul.ts` (add haul spill record + containment state) or waste-system threshold wiring
- Positive regression: Legal delivery posts single fee with no residual liability.
- Negative regression: Spill load en route; assert spill state + cleanup fee + violation + soil/water spread.

## F-03 — Medium

- Finding: Trailer-bed chemical/feed cleanout between lots is convention rather than recorded state: no verified cleanout-record helper with a live haul caller proves prior-crop/chemical/feed removal, so cross-lot contamination removal is a gap.
- Fix (exact file/symbol): `src/farmbench/engine/crop-haul.ts` or storage-logistics (add trailer cleanout record + haul caller)
- Positive regression: Cleaned trailer preserves grade.
- Negative regression: Haul feed/chemical residue then food-grade grain without cleanout; assert contamination follows `L-<order.id>-ELEV` to every buyer.

## F-04 — Medium

- Finding: Duplicate delivery/settlement relies on deterministic `L-<order.id>-ELEV` + fee guards across dual hooks; under reflection + replay the ordering guarantee is convention-guarded rather than single-helper-pinned.
- Fix (exact file/symbol): `src/farmbench/engine/crop-haul.ts` (pin single receipt-idempotency helper + replay test)
- Positive regression: Single delivery posts one receipt + one fee.
- Negative regression: Replay completion + Night hook + reflection; assert exactly one received lot and one handling-fee posting.

## F-05 — Low

- Finding: Second-truck slot independence is modeled, but duplicate-slot exploit ordering (both trucks bound to one order) is guarded by scheduler capacity rather than a dedicated double-booking helper; minor friction point.
- Fix (exact file/symbol): `src/farmbench/engine/scheduler/capacity.ts` (document double-booking refusal or add explicit helper)
- Positive regression: Second truck recovers paused order.
- Negative regression: Bind both `grain_truck_25t` + `grain_truck_second` to one haul; assert safe refusal or single binding with observation.

## Verified as current (not findings)

- Load gate + settlement (`haulLoadGate`, `HaulLoadGateCode`, `applyHaulWorkOrder`, `recordedHaulDistanceKmBasis`, `truckLoadsForBushels`, `TRUCK_PAYLOAD_SHORT_TONS`, `DEFAULT_BUSHEL_WEIGHT_LB`, `ELEVATOR_HANDLING_CENTS_PER_BU`) and deterministic receipt `L-<order.id>-ELEV` verified with live callers.
- Axle/frost + logistics (`axleLimitLb`, `springFrostRestrictionsActive`, `CALIBRATED_MACHINERY`, `haulDistanceKm`, `rankHaulDestinations`, `logisticsToolEntries`, `marketChannelsToolEntries`) verified present.
- Fuel/wear/repair (`roadHaulBurnL`, `chargedRoadKm`, `applyMachineWear`, `breakdownHazard`, `machineGrounded`, `machineFuelBurnL`, `fuelBurnAgainstReserve`, `FUEL_TANK_RESERVE_L`, `coldStartFailureRisk`, `machineColdExposureLossPct`, `repairMachine`, `machineSaleQuoteCents`, `auctionSettlement`, `openRepairJob`/`completeRepairJob`) verified present.
- Provenance/quality/settlement (`consumeInventoryQuantity`, `storedQuantityInStructure`, `effectiveGradeForLot`, `mycotoxinRiskIndex`, `settledLotPriceCents`, `recordCustomWorkSale`, `postLedgerEntry`, `computeNav`/`forcedLiquidationNav`/`scoreFarmRun`) verified present.
