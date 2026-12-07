# Stage 2 — Tank warming

`dairyTankTick`, ambient heat wiring, and temperature rise across the day.

## What works

- Ambient heat is wired: the Night tick calls `dairyTankTick` with `ambientC: runWx.tMaxC` ([[src/farmbench/engine/livestock-tick.ts#advanceHerdForTick]]), where `runWx` is the single regime-aware `weatherForRunDay` source.
- `nextTankTempC` ([[src/farmbench/engine/dairy-operations.ts#nextTankTempC]]) models passive conduction `(ambient - tank) * 0.12` capped at 4 C/tick, adds a flat 3 C/tick on failure, subtracts cooler capacity, and floors at the 3 C target.
- Cooler capacity is state-derived: `coolerForHerdWithTank` folds the bound tank's condition, thermostat calibration and serviceability into the removal rate ([[src/farmbench/engine/dairy-operations.ts#bulkTankCoolerCapacityCPerTick]]).

## What is broken or missing

- The final value is `Math.min(ambient, ...)`, so when the day's `tMaxC` is below the 3 C target the tank is pushed below target to ambient. There is no milk-freezing floor or penalty, so a winter night can "cool" milk below its freezing point for free.
- `ambientC` is the day's maximum, applied as the tank's ambient every tick. A hot afternoon is treated as the whole-day ambient, biasing warming upward on the shoulder hours.

## How to fix

Floor the tank at a milk-freezing minimum and add a freezing-quality penalty; use a diurnal ambient or the tick-hour temperature rather than `tMaxC`. See F-M4 and F-L2.
