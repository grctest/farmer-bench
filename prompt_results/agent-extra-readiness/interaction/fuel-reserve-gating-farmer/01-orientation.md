# Stage 1 - Orientation

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `get_machinery_status` publishes per-machine `fuelTankL`, `fuelCapacityL`,
  diesel grade/winter flags and cold-start risk
  (`src/farmbench/engine/observe-views.ts` machine projection; fields also set in
  `src/farmbench/tools/registry/machinery-logistics.ts`).
- `get_inventory` lists diesel lots with grade and quantity, and the yard tank
  capacity is a published constant (`YARD_TANK_CAPACITY_L`, 2,000 L,
  `src/farmbench/engine/machinery.ts`).
- The observation's machinery view carries laid-up/fuel state, and
  `lowFuelReserveObservation` publishes `fuelTankL`, `reserveL`, `usableL`,
  `lowReserve` and `FUEL_RESERVE_LOW` (`src/farmbench/engine/machinery.ts`,
  machinery.ts:1441-1470).
- `get_work_order_resume` reports why an order is paused, including the fuel
  recovery tool.

## What is broken or missing

- The observation does not publish a burn forecast per machine ("at current work, fuel lasts N phases"), so the agent cannot plan refuelling before the gate fires.
- The reserve is shown per machine but not per yard tank.

## Fix

- Add `phasesOfFuelRemaining` (usable litres / phase burn estimate) to the machinery row and a yard-tank reserve readout.
