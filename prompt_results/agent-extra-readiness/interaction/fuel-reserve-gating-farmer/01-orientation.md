# Stage 1 — Orientation

## Question

Do `get_machinery_status`, `get_inventory` and `buildObservation` give the agent tank level, capacity, diesel stock and a burn forecast before work is committed?

## Intended contract (docs)

`lat.md/machinery-labor.md#Fuel and logistics` (lines 13–17) publishes burn (`machineFuelBurnL`), tank sizing (`defaultFuelCapacityL`), bulk discounts (`fuelBulkDiscountRate`), a safety floor (`FUEL_TANK_RESERVE_L`), delivery pricing (`fuelDeliveryCostCents`) and the yard tank (`YARD_TANK_CAPACITY_L`). `lat.md/tools.md#Observations` says the observation projects farm truth compactly so an agent can act; `lat.md/tool-domains.md#Work-order tools` says results annotate work orders with ids/status/enabling tools so an agent knows what still needs scheduling.

## What works

- `get_machinery_status` is live (`invokeTool(..., 'get_machinery_status', {})` → `ok: true`) and exposes per-machine `fuelTankL`, `fuelCapacityL` and `winterDiesel` at `src/farmbench/tools/registry/machinery.ts:210-212`.
- `get_inventory` is live and returns lots as a JSON array; its first lot on seed 1 is the opening diesel stock `L-001`, `productId: 'diesel'`, `quantity: 1000`, `unit: 'L'`, `valueCents: 120000` (`src/farmbench/engine/scenario.ts:100-107`).
- The fuel tools are registered and reachable: `refuel`, `refuel_generator`, `get_machinery_status`, `get_work_order_resume`, `get_inventory` (probe `fuelToolNames`).
- `buildObservation` itself is populated (35 top-level keys in the probe) and its `alerts` do surface a dry-tank pause reason verbatim — `work_order:WO-001` → `"machine refuel — tank dry"` (probe2 `recovery.dry.observeAlertMentionsFuel`).

## What is broken or missing for an AI agent

- **The default fleet is not in the fuel regime at all.** All ten seed-1 machines report `fuelTankL: null` and `fuelCapacityL: null` in `get_machinery_status`. The tank fields are optional (`src/farmbench/engine/state/land-state.ts#MachineState.fuelTankL:56`) and the opening scenario never sets them. An agent that does not explicitly call `refuel` first sees `null` and cannot reason about burn.
- **No fuel content in the observation.** Probe fields `observationMentionsFuel: []` and `buildObservationFuelKeys: []`: none of the 35 keys in `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`) mentions fuel, tank, diesel or reserve. Only the pause-reason alert appears once a tank has actually run dry.
- **No burn forecast anywhere agent-visible.** `get_machinery_status` reports engine hours, condition and tank, but never the catalog `fuel_l_per_hour` for the bound operation or expected litres per field hour. The agent cannot plan a refuel from the published tools.
- **The dry-fuel alert names no recovery tool.** In `src/farmbench/engine/observe.ts:893-919`, machine-breakdown and weather pauses get explicit instructions (`repair_machine`, `activate_work_order`); a `paused_operator` order with reason `"machine refuel — tank dry"` falls through to the raw `pausedReason` at line 917 — no `refuel`, no `activate_work_order`.
- **`pendingInputs` does not include fuel deliveries.** `src/farmbench/engine/observe.ts:764-782` filters only `kind === 'input_delivery'`, so an ordered-but-not-yet-arrived `fuel_delivery` (kind set at `src/farmbench/tools/registry/machinery-logistics.ts:513`) is invisible in the observation until `get_inventory` / `get_notices` is called separately.

## Fix

1. Seed `fuelTankL`/`fuelCapacityL` from `src/farmbench/engine/machinery-system.ts#fuelCapacityFor:312` for every opening machine in `src/farmbench/engine/scenario.ts`, so the fleet is in the burn/gate regime by default.
2. Add a `fuel` view to `src/farmbench/engine/observe.ts#buildObservation` with per-machine tank/capacity/reserve, `yardDieselL`, incoming `fuel_delivery` litres and `dueDay`, and a burn forecast from catalog `fuel_l_per_hour`.
3. Extend the paused-order alert branch at `src/farmbench/engine/observe.ts:908-917` for `pausedReason === 'machine refuel — tank dry'` to name `refuel` then `activate_work_order`, and include `fuel_delivery` items in `pendingInputs` (764-782).

## Evidence citations

`src/farmbench/tools/registry/machinery.ts#machineryToolEntries:148-219`; `src/farmbench/tools/registry/observe.ts#observeToolEntries:330-357`; `src/farmbench/engine/observe.ts#buildObservation:764-782,893-919`; `src/farmbench/engine/scenario.ts:100-107`; `src/farmbench/engine/state/land-state.ts:56`; probes `fuel-probe.out2.json` fields `stage1.observationKeys`, `stage1.observationMentionsFuel`, `stage1.buildObservationFuelKeys`, `stage1.machinery.machines[*].fuelTankL`, `stage1.dieselLots`; `fuel-probe2.out.json` field `recovery.dry.observeAlertMentionsFuel`.
