# Stage 4 — Reserve floor

Persona step: decide whether `FUEL_TANK_RESERVE_L` is consumed by burn/refuel/gating or is a dead constant.

## Source-verified consumers

`src/farmbench/engine/machinery.ts#FUEL_TANK_RESERVE_L = 5` (1121) is consumed by:
- `lowFuelReserveObservation` (1198–1214) → `usableL`, `lowReserve`, alert code;
- `fuelBurnAgainstReserve` (1221–1241) → clamps drawable litres to `tank - 5` and flags `dry`;
- `src/farmbench/engine/machinery-system.ts:1434` → low-reserve notice text;
- `src/farmbench/engine/scheduler/machine-capability.ts:254,263,278` → `FUEL_EMPTY`/`FUEL_REQUIRED` verdict with `enablingTool:'refuel'`;
- `src/farmbench/tools/registry/machinery-logistics.ts:649,794` → refuel result `fuelReserveL`/`usableL`;
- `src/farmbench/tools/registry/inputs.ts:975` → reserve readout on input-applied burn.

## Runtime probe (seed 1)

`get_machinery_status` showed `fuelReserveL:5` and `usableFuelL` = tank−5 for regime machines (70→65, 250→245). After a synthetic drawdown to 10 L, `usableFuelL:5`. The constant is therefore **not dead**.

## What works / what is broken

- **Works**: one constant governs observation, burn clamp, gate and notice; the floor is unreachable by work but refillable by `refuel`.
- **Broken / missing**: the reserve is invisible in `get_work_order_resume` and not part of `Observation`; only the machinery-status tool surfaces it. A text-only agent reading one observation cannot plan around the floor.
- **Fix**: add optional `fuelReserveL`/`usableFuelL` to `Observation.capacity` or a per-machine slice in `buildObservation` (`engine/observe.ts#buildObservation`) using `lowFuelReserveObservation`, keeping `get_machinery_status` unchanged.
