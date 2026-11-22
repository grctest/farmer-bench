# Stage 3 - Yard tank

Intended behavior: the yard tank has a published capacity (2,000 L) and a published reserve floor (5 L), and the agent can refill before a window. `lat.md/machinery-labor.md#Fuel and logistics` cites `src/farmbench/engine/machinery.ts#YARD_TANK_CAPACITY_L`, `#FUEL_TANK_RESERVE_L`, `#refuelTank`, and `#defaultFuelCapacityL` for this stage.

## What works now

- Capacity is enforced in both buy paths. `orderYardFuel` (`src/farmbench/tools/registry/machinery-logistics.ts:530-578`) rejects when `onHand + incoming + litres > YARD_TANK_CAPACITY_L` (`:540`) with `TANK_CAPACITY`; the yard-draw branch of `refuel` applies the same guard at `:299-313` using `pendingFuelLitres` (`:410-417`). `YARD_TANK_CAPACITY_L = 2000` is at `src/farmbench/engine/machinery.ts:585`.
- Seed-1 probe: with 1,000 L on hand, a 1,000 L order was accepted (fills the tank exactly) and a second 1,000 L order was refused with `TANK_CAPACITY`. A 2,000 L order from the opening state is also refused.
- Machine tanks size correctly: `defaultFuelCapacityL` (`machinery.ts:603-618`) gives combine 500 L, truck 300 L, sprayer 200 L, tractor 200 L, loader 70 L; `refuelToolEntry` uses the machine's `fuelCapacityL`, then the catalog capacity, then this fallback (`machinery-logistics.ts:219-222`, `catalogFuelCapacity` at `:428-451`).
- Winter grade is expressible: `refuel` accepts `grade: summer|winter` (`machinery-logistics.ts:197-204`) and stamps `winterDiesel` on the machine (`:268`, `:340`). `applyFuelColdNotice` emits `FUEL_GELLING_RISK` for summer diesel on freezing days (`src/farmbench/engine/machinery-system.ts:733-765`), and cold-start breakdown uplift applies without winter grade (`:121-129`).
- Cap clamping on a machine fill is real: `fill = Math.min(litres, space)` with a `TANK_FULL` rejection (`machinery-logistics.ts:223-232`).

## What is broken or missing now

- **F-04 (MEDIUM): the reserve floor is a dead constant.** `FUEL_TANK_RESERVE_L = 5` exists only at `src/farmbench/engine/machinery.ts:595`; a search across `src/farmbench/engine` and `src/farmbench/tools` finds no production caller. The burn path drains a machine to exactly 0 when `tankBefore < burnL` (`src/farmbench/engine/machinery-system.ts:158-168`) and the stockout path pauses the order (`:187-199`). Probe: a 1 L tank went to 0 and paused work. There is no reserve warning, no reserve field in the tool data, and no floor the "never breach reserve" persona can defend. This corroborates the still-open `input-bulk-buyer-farmer` F-05.
- **F-11 (LOW): `refuelTank` is dead code.** `src/farmbench/engine/machinery.ts:150-156` exports a clean `refuelTank(current, amount, capacity)` clamp, but no engine or tool file calls it; the live fill logic is duplicated inline in `machinery-logistics.ts:223-232` and `:294-313`. The design doc names the helper as the fill path, so this is doc/code drift.
- **F-08 (LOW): no refill-timing control.** `refuel` exposes `litres`, `source`, `grade`, and optional `machineId`, but no delivery-day argument. `nextMorning` (`machinery-logistics.ts:419-426`) always schedules day+1. The persona can pre-order one day ahead but cannot express a delivery date matched to a fieldwork window.
- The capacity guard counts `pendingIncoming` but the duplicate-id crash (stage 2, F-01) can put two pending orders into that sum, so a bulk buyer expanding toward the cap is exactly the path that crashes.

## Exact fixes

1. (F-04) Consume `FUEL_TANK_RESERVE_L` in both the tool and the burn path: cap burn at `tankBefore - FUEL_TANK_RESERVE_L`, expose `reserveFloorL` in `get_machinery_status`, and emit a `FUEL_RESERVE_LOW` notice when a tank approaches the floor. If reserve is intended as a yard-tank floor instead, apply it to `orderYardFuel`'s headroom check and report the cushion.
2. (F-11) Replace the inline clamps at `machinery-logistics.ts:223-232` and `:294-313` with calls to `refuelTank` so the documented helper is the single fill path.
3. (F-08) Add an optional bounded `deliveryDay` argument to `refuel`, validated against horizon and tank headroom, and store it on the `fuel_delivery` scheduled item; keep next-morning as the default.
