# Stage 4 - Reserve floor

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

`FUEL_TANK_RESERVE_L = 5` (`src/farmbench/engine/machinery.ts`, machinery.ts:1384) is consumed, not dead:

- dispatch gate: a machine at or below the reserve is refused with `FUEL_EMPTY` and `enablingTool: 'refuel'` (`src/farmbench/engine/scheduler/machine-capability.ts`, machine-capability.ts:290-305);
- burn clamp: `fuelBurnAgainstReserve` never draws below it (machinery.ts:1477-1497);
- readout: `lowFuelReserveObservation` reports `usableL` and `FUEL_RESERVE_LOW` (machinery.ts:1454-1470);
- notices: the machinery pass emits a reserve notice (machinery-system.ts:2318);
- refuel/inputs tools quote it back to the agent (machinery-logistics.ts:1012-1016; inputs.ts:1000).

## What is broken or missing

- The reserve is a fixed 5 L for every machine kind (a 500 L combine and a 70 L loader), so it is a near-zero floor for big machines and a large one for small ones.
- Yard tank and generator reserves are separate concepts (`generatorReserveHoursForState`), with no shared reserve vocabulary.

## Fix

- Make the reserve proportional to tank capacity (with 5 L as a floor), or document why one absolute floor is intentional; name the reserve in the `FUEL_EMPTY` refusal (already done via `reserveL`).
