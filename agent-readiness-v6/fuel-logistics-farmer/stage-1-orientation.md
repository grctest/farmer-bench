# Stage 1 — Orientation (fuel-logistics farmer)

## Stage verdict

**Partially functional.** `get_machinery_status`, `get_input_market`, `get_supply_shocks`, `get_action_capacity` and `get_observation` exist and publish machine tanks, market quote, shocks and work windows; no consolidated yard/incoming/burn view is projected into observation.

## Scope

Machine tanks, usable fuel above reserve, yard diesel lots, pending deliveries, burn demand, work windows and shock warnings visible before a window.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | `get_machinery_status` in `src/farmbench/tools/registry/machinery.ts#machineryToolEntries:184`; `get_input_market` in `src/farmbench/tools/registry/markets.ts#marketsToolEntries:1219`; `get_supply_shocks` in `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries:229`; `get_action_capacity` in `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries:165` | source-verified |
| Provider schema / aliases | Read-only closed schemas via `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Handler | `src/farmbench/engine/machinery.ts#lowFuelReserveObservation` is consumed by `get_machinery_status`; pending deliveries from `pendingFuelLitres` | source-verified |
| Engine mutation | None (read-only) | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/machinery-system.ts#deliverDueFuel`, `#createMachinerySystem` | source-verified |
| Persisted state / invariants | Machine `fuelTankL`, inventory diesel lots, `scheduled` fuel deliveries, `supplyShocks`; `assertStateInvariants` | source-verified |
| Observation | `src/farmbench/engine/observe-views.ts` has no yard-diesel/forecast-burn/shock fuel view | source-verified |
| Ledger / NAV / scoring | No posting; `src/farmbench/engine/scoring.ts#scoreFarmRun` reads machinery/inventory state | source-verified |

## Positive path

The agent can read per-machine tanks and `litresAboveReserve`, the input-market diesel quote, supply shocks and action capacity, and the work-order list from observation before committing to a field window.

## Negative / guard path

Yard litres on hand, incoming delivery litres and forecast burn for queued orders must be joined manually across tools; no single fuel alert names the next enabling tool when a tank runs dry.

## Citations

`src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`, `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`, `src/farmbench/engine/machinery.ts#lowFuelReserveObservation`, `src/farmbench/tools/registry/machinery-logistics.ts#pendingFuelLitres`, `src/farmbench/engine/observe-views.ts`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

- F-82-2 — Medium — add a bounded fuel observation view with yard litres, pending litres, per-machine reserve and forecast burn with enabling tools.
