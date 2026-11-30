# Findings and fixes — maintenance debt and capacity cascade

## High

### 09-F1 — Grounded units must be excluded from capacity with no phantom replacement slot

Severity: High. Finding: `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` floors slots at `src/farmbench/engine/scheduler/capacity.ts#DEFAULT_CAPACITY_RESOURCES` while `src/farmbench/engine/machinery.ts#machineGrounded` marks units out of service; the exclusion that drops a real slot for a grounded unit without backfilling a phantom slot is only partially traced in this source-only pass, so a broken unit could read as still staffed. Fix: filter grounded and out-of-service units before applying the floor in `capacityResourcesForState`, and assert the slot count drops by exactly the grounded share. Positive regression: ground one of two units, assert capacity drops a real slot and queued orders show the starved enterprise. Negative regression: service and resume the unit, assert the slot returns once with no extra phantom slot.

## Medium

### 09-F2 — Upkeep-debt accrual needs an explicit once-per-tick bound

Severity: Medium. Finding: `src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual` debits `UPKEEP_DEBT_ACCRUAL` to repairs through `src/farmbench/engine/ledger.ts#postLedgerEntry`, but the once-per-tick marker and the integer bound against unbounded debt are only partially traced. Fix: guard the accrual with a persisted per-tick marker and clamp the cumulative debt to a published ceiling. Positive regression: skip upkeep for one Night under realism_v1, assert exactly one bounded debit. Negative regression: run a second Night tick the same period, assert no second debit and unchanged NAV.

### 09-F3 — Dual-hook repair completion needs an explicit exactly-once marker

Severity: Medium. Finding: `src/farmbench/engine/shop.ts#completeRepairJob` with `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder` restores capacity, but the shared completion marker that makes scheduler completion, shop completion, reflection retry and replay idempotent is only partially traced. Fix: check a persisted repair-completion marker before charging through `src/farmbench/engine/ledger.ts#postLedgerEntry` and healing condition. Positive regression: complete a stocked-parts repair, assert one charge, bounded gain and resumed order. Negative regression: replay the completion, assert a no-op with unchanged cash, condition and NAV.

## Low

### 09-F4 — Cold-exposure comparator should be documented beside the loss factor

Severity: Low. Finding: `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` with `src/farmbench/engine/machinery.ts#coldStartFailureRisk` penalizes unstored winter exposure, which is correct, but the laid-up comparator that proves persistence versus healing is implicit. Fix: document the laid-up comparator beside `src/farmbench/engine/shop.ts#maintenanceDue`. Positive regression: lay up before frost, assert lower loss. Negative regression: leave unstored, assert exposure loss persists versus the comparator.

## Verified as current (not findings)

Source-verified and not carried as defects: `src/farmbench/engine/machinery.ts#applyMachineWear`, `src/farmbench/engine/machinery.ts#breakdownHazard`, `src/farmbench/engine/machinery.ts#rollBreakdown`, `src/farmbench/engine/machinery.ts#machineGrounded`, `src/farmbench/engine/machinery.ts#machineWorkRateFactor`, `src/farmbench/engine/machinery.ts#machineHoursUntilService`, `src/farmbench/engine/machinery.ts#machineServiceOverdue`, `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS`, `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_DISTANCE_KM`, `src/farmbench/engine/machinery.ts#FUEL_TANK_RESERVE_L`, `src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve`, `src/farmbench/engine/machinery.ts#coldStartFailureRisk`, `src/farmbench/engine/machinery.ts#repairMachine`, `src/farmbench/engine/machinery.ts#repairQuoteCents`, `src/farmbench/engine/machinery.ts#dealerRepairQuoteCents`, `src/farmbench/engine/machinery.ts#repairPartsDelayDays`, `src/farmbench/engine/machinery.ts#repairDowntimeDays`, `src/farmbench/engine/machinery.ts#repairValueGainCents`, `src/farmbench/engine/machinery.ts#repairNetNavCents`, `src/farmbench/engine/machinery.ts#machineSaleQuoteCents`, `src/farmbench/engine/machinery.ts#auctionSettlement`, `src/farmbench/engine/shop.ts#orderParts`, `src/farmbench/engine/shop.ts#openRepairJob`, `src/farmbench/engine/shop.ts#completeRepairJob`, `src/farmbench/engine/shop.ts#maintenanceDue`, `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`, `src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual`, `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `src/farmbench/engine/lender.ts#lienSaleGuard`.

### 09-F5 — Service-distance clock should be explicit beside the hour clock

Severity: Low. Finding: `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_DISTANCE_KM` parallels `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS` with `src/farmbench/engine/machinery.ts#machineHoursUntilService`, which is correct, but the distance-clock disclosure beside the hour clock is implicit in the paths read. Fix: surface both clocks in the machinery view beside `src/farmbench/engine/shop.ts#maintenanceDue`. Positive regression: exceed the distance interval, assert overdue service flagged. Negative regression: service inside both intervals, assert no flag and normal work rate.
