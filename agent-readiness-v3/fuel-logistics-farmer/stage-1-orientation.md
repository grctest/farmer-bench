# Stage 1 - Orientation

Intended behavior: before a fieldwork window stalls, the agent can see tank levels, machine burn rates, and upcoming fieldwork demand. `lat.md/tools.md#Observations` says `buildObservation` projects farm truth into one view; `lat.md/tool-catalog.md#Machinery and labor` lists `get_machinery_status` as the machinery read path; `lat.md/engine-support.md#Effects and commands#Memory and physics` says `planOperation` computes duration and fuel.

## What works now

- The public surface is discoverable: `listTools()` returns 401 tools, including `get_machinery_status`, `get_inventory`, `get_supply_shocks`, `refuel`, `start_work_order`, and `activate_work_order`. All are reachable in the morning/afternoon/evening phases through `invokeTool`.
- `get_machinery_status` (`src/farmbench/tools/registry/machinery.ts:143-211`) returns real per-machine truth, including `fuelTankL`, `fuelCapacityL`, and `winterDiesel` at lines 205-207. Seed-1 probe: all ten starting machines are returned; none has `fuelTankL` set at game start (they enter the fuel regime only after a `refuel` call).
- `get_inventory` exposes the starting 1,000 L diesel lot (`L-001`, 120,000c), so yard stock is inferable by filtering productId `diesel`.
- `get_supply_shocks` (`src/farmbench/tools/registry/advanced-systems.ts:212-247`) reports active shocks and, when given `category: 'fuel'`, the rationing percentage and price multiplier.
- Upcoming fieldwork is discoverable through `get_work_orders` and the field/work-window tools; a proposed order names `activate_work_order` in the observation alert (`src/farmbench/engine/observe.ts:878-892`).

## What is broken or missing now

- **F-05 (MEDIUM): `buildObservation` has no fuel information at all.** `src/farmbench/engine/observe.ts` contains no tank, diesel, burn, or fuel-shock field (the only "tank" hits are dairy tank temperature at lines 1792-1801). The agent must proactively call three separate tools (`get_machinery_status`, `get_inventory`, `get_supply_shocks`) and join them itself. "See demand before windows" is not supported: there is no burn forecast for queued work orders anywhere on the public surface.
- Machine tanks start unset (`fuelTankL` undefined). `src/farmbench/engine/machinery-system.ts:98` only computes burn when `machine.fuelTankL !== undefined`, so an agent that never refuels sees zero fuel burn and zero fuel constraint. Fuel is opt-in, not a standing fact of the world.
- The shock warning is only on demand: `get_supply_shocks` must be called with the right category; a fuel shock never appears in the midnight/observation alert stream for this persona.

## Exact fixes

1. Add a compact `fuel` view to `buildObservation` in `src/farmbench/engine/observe.ts`: `yardDieselL`, per-machine `{ machineId, tankL, capacityL, winterDiesel }`, `forecastBurnL` for active/queued orders, and `fuelShock` (price multiplier, rationing pct) with an enabling-tool hint (`refuel`, `get_supply_shocks`). Keep it bounded to the top few machines and use the existing alert-priority/id conventions at lines 878-896.
2. Give starting machines a defined `fuelTankL` (e.g., `defaultFuelCapacityL`) in the opening state if fuel is meant to be a standing constraint; otherwise document that the regime is opt-in via `refuel` so agents do not assume a hidden fuel meter.
3. Surface an active `fuel` category shock as an observation alert naming `get_supply_shocks`, so the quartermaster sees the warning before committing to a bulk buy.
