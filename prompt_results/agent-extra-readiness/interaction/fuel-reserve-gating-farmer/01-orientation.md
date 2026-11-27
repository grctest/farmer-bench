# Stage 1 — Orientation

Persona step: read tank level, capacity, diesel stock and burn forecast before committing work.

## Source-verified

- `get_machinery_status` (`tools/registry/machinery.ts:694`) publishes `fuelTankL`, `fuelCapacityL`, `inFuelRegime`, `winterDiesel`, `fuelReserveL: FUEL_TANK_RESERVE_L`, `usableFuelL: lowFuelReserveObservation(machine).usableL`, `lowFuelReserve`, `coldStartRiskPct` and `freezing`.
- `get_inventory` (`tools/registry/observe.ts#observeToolEntries`, order 2) returns diesel lots; seed 1 has `L-001 diesel 1000L valueCents 120000` with `storageStructureId:'fuel_tank'`.
- `buildObservation` (`engine/observe.ts#buildObservation`) includes `capacity`, fields/work orders and v6 `upkeep`/`forecast` views; it does not include a per-machine fuel view, so the agent must call `get_machinery_status` separately.
- Low-fuel alert code `FUEL_RESERVE_LOW` is published by `machinery.ts#FUEL_RESERVE_LOW_ALERT_CODE:1186`; `lowFuelReserveObservation` (1198–1214) computes usable litres above the 5 L floor.

## Runtime probe (seed 1)

`get_machinery_status` opening fuel regime: `utility_tractor_75 tank 70 / capacity 70, usable 65, reserve 5`; `row_crop_tractor_150 250/250, usable 245`; implements have `tank:null`. `get_inventory` showed one diesel lot of 1000 L. After synthetic tank drawdown to 10 L, `usableFuelL:5, lowFuelReserve:false` (10 > 5); a tank at exactly 5 would report `lowReserve:true`.

## What works / what is broken

- **Works**: tank, reserve and stock are visible through two public tools with consistent reserve derivation.
- **Broken / missing**: no burn forecast appears in `get_action_capacity` or the observation — the agent must infer burn from `machineFuelBurnL` (not exposed as a tool). `lat.md/machinery-labor.md#Fuel and logistics` describes burn as a planning input.
- **Fix**: add a `fuelBurnForecastL` field to `get_action_capacity` (`tools/registry/scheduler.ts#get_action_capacity`) computed from each active order's machine and `machineFuelBurnL(hours, fuelRateLPerHour(machine, catalog))`, so the agent can compare usable litres against planned burn before dispatch.
