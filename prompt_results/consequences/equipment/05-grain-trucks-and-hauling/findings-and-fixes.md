# Findings and fixes

Ranked Critical, then High, Medium, Low for consequence audit — grain trucks and hauling. Source-only; every finding needs exact file/symbol fix and positive/negative regressions.

## Critical

None verified as Critical (no state corruption, harness crash, money mint, or core-loop blocker found in the traced seams).

## Medium

### F-05-01 — Medium

Finding: Trailer-bed cleanout between lots is convention, not recorded state.

Exact file/symbol: ``src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder` (no cleanout-record helper; `cleanImplementToolEntry` covers implements, not trailer beds)`.

Fix: Add trailer cleanout record + haul caller; refusal/cost/history until cleaned.

Positive regression: P:paid cleanout preserves grade.

Negative regression: N:haul residue then food-grade grain without cleanout → contamination must follow lot

## Low

### F-05-02 — Low

Finding: Dual-hook/reflection receipt ordering is convention-guarded, not single-helper-pinned.

Exact file/symbol: ``src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder` + elevator receipt path`.

Fix: Pin single receipt-idempotency helper ordering Night/completion/reflection; replay test.

Positive regression: P:single delivery → one receipt/one fee.

Negative regression: N:replay completion+Night+reflection → exactly one lot/one fee

## Resolved since prior audit

- F-05 double-booking helper: **RESOLVED** `src/farmbench/engine/scheduler/capacity.ts#truckDoubleBookingRefusal` + `#TRUCK_DOUBLE_BOOKING_CODE` with live caller in `src/farmbench/engine/scheduler/machine-capability.ts`; second bind refused with enabling tool `get_action_capacity`.
- F-01 fire path: **RESOLVED** `src/farmbench/engine/machinery-system.ts#rollMachineFireIgnition` → `#settleMachineFireLoss` (per-tick fleet pass, laid-up exempt) with cost via `src/farmbench/engine/emergency-response.ts#settleMachineFireCleanup`; history preserved.
- F-02 spill path: **RESOLVED** `src/farmbench/engine/machinery.ts#recordMachineSpill` → `#cleanMachineSpill`, settled by `src/farmbench/engine/machinery-system.ts#settleMachineSpills` with containment/cleanup and idempotency.
- F-04 receipt idempotency: **RESOLVED (downgraded to Low)** Deterministic `L-<order.id>-ELEV` receipt plus handling-fee guards verified at `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder` and `src/farmbench/engine/elevator.ts#truckLoadsForBushels`; residual ordering-under-replay concern kept as Low finding F-05-02.

## Verified as current (not findings)

- `haulLoadGate`, `HaulLoadGateCode`, `applyHaulWorkOrder`, `recordedHaulDistanceKmBasis`, `truckLoadsForBushels`, `TRUCK_PAYLOAD_SHORT_TONS`, `ELEVATOR_HANDLING_CENTS_PER_BU` verified with live callers.
- `axleLimitLb`, `springFrostRestrictionsActive`, `CALIBRATED_MACHINERY`, `haulDistanceKm`, `rankHaulDestinations` verified with live callers.
- `roadHaulBurnL`, `chargedRoadKm`, `applyMachineWear`, `breakdownHazard`, `machineGrounded`, `machineWorkRateFactor`, `machineFuelBurnL`, `fuelBurnAgainstReserve`, `FUEL_TANK_RESERVE_L`, `coldStartFailureRisk`, `repairMachine`, `repairQuoteCents`, `repairPartsDelayDays`, `repairDowntimeDays`, `machineSaleQuoteCents`, `auctionSettlement` verified with live callers.
- `truckDoubleBookingRefusal`, `TRUCK_DOUBLE_BOOKING_CODE`, `rollMachineFireIgnition`, `settleMachineFireLoss`, `recordMachineSpill`, `cleanMachineSpill`, `settleMachineSpills`, `fuelLotExitGate` verified with live callers.
- `effectiveGradeForLot`, `mycotoxinRiskIndex`, `settledLotPriceCents`, `consumeInventoryQuantity`, `postLedgerEntry`, `computeNav`, `scoreFarmRun`, `assertStateInvariants`, `buildObservation`, `runTick` verified with live callers.
