# Stage 3 - Burn

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/engine/machinery.ts#machineFuelBurnL` (machinery.ts:1536-1567) validates hours and rates and applies calibration, terrain and fuel-quality uplifts.
- Live callers: the machinery Night pass (`src/farmbench/machinery-system.ts`, machinery-system.ts:405 via `burnForMachine`, 915) and the input/tool path (`src/farmbench/tools/registry/inputs.ts`, inputs.ts:972).
- The burn is a physical tank draw through `fuelBurnAgainstReserve` (machinery.ts:1477-1497): it consumes only litres above `FUEL_TANK_RESERVE_L`, reports `dry` when the request exceeds usable litres, and writes `tankAfterL` back on the machine (machinery-system.ts:499-501, 508, 519).
- A dry burn stalls the order instead of running on empty (machinery-system.ts:504-510).

## What is broken or missing

- The tank draw and the ledger posting are separate steps: `postWorkOrderCosts` prices the *requested* burn litres from the order, not the *applied* litres from the tank draw, so a dry (partial) burn can be charged at full litres.
- No persisted reconciliation between tank litres before/after and litres expensed.

## Fix

- Carry `appliedBurnL` from `fuelBurnAgainstReserve` into `postWorkOrderCosts` (or persist it on the order) so cost equals litres actually burned, and add a per-machine fuel reconciliation (opening + fills - burn = closing).
