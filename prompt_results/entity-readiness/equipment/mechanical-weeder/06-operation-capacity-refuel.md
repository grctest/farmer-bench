# Stage 6 — Operation, capacity, buffers and refuel

**Stage verdict: Fully functional.** **Evidence class: source-verified.** No runtime probe was performed.

**Run frame:** seed `'MW-AUDIT-7'`, `standard`, default opening, 365-day horizon. Runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence (file / symbol / literal) | Class |
|---|---|---|---|
| Diesel 120¢/L + 15¢ delivery | Pass | `DIESEL_PRICE_CENTS_PER_L = 120`, `FUEL_DELIVERY_FEE_CENTS_PER_L = 15` (`engine/fuel-pricing.ts` lines 22–24); `deliveredFuelPriceCentsPerL` (`machinery.ts#deliveredFuelPriceCentsPerL` line 1378) | source-verified |
| Bulk 2% @500 L, 5% @1000 L, no stacking | Pass | `FUEL_BULK_DISCOUNT_TIERS` = [{1000,0.05},{500,0.02}], `fuelBulkDiscountRate` returns first matching tier (`fuel-pricing.ts` lines 16–35) | source-verified |
| 5 L reserve enforced before the pass | Pass | `FUEL_TANK_RESERVE_L = 5` (`machinery.ts` line 1400); `fuelBurnAgainstReserve` (line 1493) resolves draw **before** wear/hours; dry tank pauses the order with no accrued wear (`machinery-system.ts` lines 410–418) | source-verified |
| Condition / service / weather scale capacity | Pass | `machineWorkRateFactor(condition)` in `machinePhysicsForOrder`; `regimeFuelUplift`, `terrainFuelUplift`, `calibrationFuelUpliftPct` feed `workOrderFuelBurnL` (`machinery-system.ts#workOrderFuelBurnL` line 873); `machineHoursUntilService` counts down (`machinery.ts#machineHoursUntilService` line 240) | source-verified |
| Field capacity from 6.1 m | Pass | `planOperationCapacity` uses catalog `working_width_m = 6.1` and `PUBLISHED_WORK_SPEED_KMH`; `areaRateAcH` stamped on the order (`registry-work-orders.ts` lines 668–707, 1351) | source-verified |
| Partial field stops at stored boundary | Pass | Coverage masks / zone commits (`scheduler/work-orders.ts#coverageGridForOrder`, `#rasterizeOrderCoverage`, `#commitZone`; `scheduler/zone-commit.ts#applyZoneCompletion`); partial progress is acres-exact and idempotent | source-verified |
| Empty tank queues refuel rather than silently completing | Pass | `applyFuelReserveNotices` (`machinery-system.ts` line 2313), `lowFuelReserveObservation` / `FUEL_RESERVE_LOW_ALERT_CODE` (`machinery.ts` lines 1458–1492); the order pauses with a refuel-enabling notice | source-verified |
| No seed/grain buffer for the weeder | Pass | Catalog `grain_tank_bu: null`, `fuel_capacity_l: null` (equipment.json lines 674, 687); `defaultFuelCapacityL('weeder') = 100` fallback (`machinery.ts#defaultFuelCapacityL`); fuel burn is charged to the tractor power unit | source-verified |

## Complete trace

- **Public tool/action + exact schema.** `refuel_machine` / `buy_fuel` (`tools/registry/machinery.ts#refuelToolEntry`, and `inputs.ts` order tool) admit quantity/cents keys; `get_machine_status` publishes `fuelTankL`, `FUEL_RESERVE_LOW`.
- **Registration/availability predicate.** `refuelToolEntry` is the last entry of `machineryToolEntries` (line 2038), one registration; phase `M/A/E`, domain `machinery`.
- **Handler.** `refuelTank` (`machinery.ts` line 613) fills the yard tank from a delivered lot with grade gate (`fuelLotExitGate`); machine refuel stamps `fuelTankL`/`winterDiesel` and fuel-quality stamp.
- **Engine mutation.** `machineFuelBurnL` computes burn (`machinery.ts` line 1552); `fuelBurnAgainstReserve` returns the safe draw; `applyMachineWear` then consumes hours/condition only if the draw succeeds; orders pause on dry tank.
- **Scheduler/Night caller.** `deliverDueFuel` at the top of the machinery tick (`machinery-system.ts` line 268) posts arriving deliveries; `applyFuelReserveNotices` at Night (line 668); `postWorkOrderCosts` posts fuel cash at completion (`scheduler/index.ts`).
- **Persisted state & invariants.** `machine.fuelTankL`, `winterDiesel`, `fuelLotId`, `odometerKm`, `engineHours`; `finance.cashCents` = ledger. Invariants bound tank capacity and non-negative litres.
- **Observation/alert.** `FUEL_RESERVE_LOW` observation with enabling refuel tool; `lowFuelReserveObservation` publishes reserve position (`machinery.ts` line 1470).
- **Ledger/NAV settlement.** `fuelConsumptionPosting` / scheduler fuel cost debits `fuel`/`crop_protection` and credits `cash` once per order; `postLedgerEntry` rejects unbalanced postings.
- **Exact source symbols.** `fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L`, `#FUEL_DELIVERY_FEE_CENTS_PER_L`, `#FUEL_BULK_DISCOUNT_TIERS`, `#fuelBulkDiscountRate`; `machinery.ts#refuelTank`, `#machineFuelBurnL`, `#FUEL_TANK_RESERVE_L`, `#fuelBurnAgainstReserve`, `#defaultFuelCapacityL`, `#deliveredFuelPriceCentsPerL`; `machinery-system.ts#workOrderFuelBurnL`, `#deliverDueFuel`, `#applyFuelReserveNotices`; `scheduler/work-orders.ts#commitZone`.

## Findings for this stage

None. Fuel pricing, reserve and partial-field limits are live and consistent.

Back to [index](README.md).
