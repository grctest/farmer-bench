# Stage 3 — Bulk fuel

## Stage verdict: Partially functional

`refuel` with and without `machineId`, `source=yard|pump`, `grade=summer|winter`, bulk tiers, 2,000 L yard capacity, reserve floor, delivery and cash posting are all live; no `buy_fuel` tool was invented.

## Scope

Trace `refuel` with/without `machineId`, `source=yard|pump`, `grade=summer|winter`: bulk tiers, yard capacity, reserve floor, delivery, cash posting and machine-tank limits.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `refuelToolEntry` machinery `M/A/E`, single `refuel` name; no `buy_fuel` in registry (machinery-logistics.ts:182-190) | source-verified |
| Provider schema/fallback/aliases | `machineId`/`machine_id`, `litres`, `source`, `grade` admitted | source-verified |
| Dispatcher validation | safe-integer litres, source/grade closed sets (machinery-logistics.ts:195-213) | source-verified |
| Handler | yard restock without `machineId` calls `orderYardFuel`; with id checks capacity, winter swap, source premium and cash (machinery-logistics.ts:227-359) | source-verified |
| Engine | `fuelBulkDiscountRate`/`fuelDeliveryCostCents` (fuel-pricing.ts:15-42), `refuelTank` (machinery.ts:318), `YARD_TANK_CAPACITY_L=2000`, `FUEL_TANK_RESERVE_L=5`, `lowFuelReserveObservation` (machinery.ts:813,819,889) | source-verified |
| Scheduler/Night caller | `orderYardFuel` schedules next-morning delivery; machinery night pass reports reserve | source-verified |
| Persisted state/invariants | machine `fuelTankL`, `winterDiesel`, yard fuel seam; safe-integer litres | source-verified |
| Observation | `fuelReserveL`, `usableL`, `lowReserve` in results/readout | source-verified |
| Ledger/NAV/scoring | pump/yard purchases post `fuel_expense`/`cash` from shared quote | source-verified |

## Positive path

A 1,000 L yard order earns the 5% tier, respects 2,000 L capacity, posts delivery cost and raises the tank; `refuel` without `machineId` is the documented restock path.

## Negative/guard path

Missing machine id with yard source is a restock, not an error; unknown machine gives `UNKNOWN_ID`, full tank `TANK_FULL`, invalid grade/source `VALIDATION_ERROR`.

## Findings

- **IB-04 (Medium here):** yard delivery cost uses `dieselQuoteCentsPerL` without `energyMovePct`; energy beta dead. Fix at `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`.

Source label: source-verified throughout. No runtime probe was run.
