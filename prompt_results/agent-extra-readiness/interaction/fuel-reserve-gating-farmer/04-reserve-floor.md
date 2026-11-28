# Stage 4 — Reserve floor

**Status: WORKS.** The 5 L floor is consumed by burn, gating, notice and observation.
*Evidence: source-verified + runtime-probed.*

`src/farmbench/engine/machinery.ts#FUEL_TANK_RESERVE_L = 5` (1121).
Consumers: `fuelBurnAgainstReserve:1232` clamps burn to `before - reserve`;
`machine-capability.ts:253-264` refuses work at/below reserve with `FUEL_EMPTY` +
`enablingTool:'refuel'`; `lowFuelReserveObservation:1200-1214` emits `FUEL_RESERVE_LOW`;
`lat.md/machinery-labor.md#Fuel and logistics` documents the floor. (committed-artifact + source-verified.)
Seed-1 probe: `fuelBurnAgainstReserve(10, 20)` → `appliedBurnL:5, tankAfterL:5,
dry:true, lowReserve:true`. *runtime-probed.*

The constant is not dead. No defect at this stage.
