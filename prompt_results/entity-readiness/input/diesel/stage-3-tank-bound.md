# Stage 3 — Tank bound

`refuelTank` must bound the machine tank at capacity, burn must stop at the 5 L reserve, and an overfill must fail specifically without minting litres.

## Verdict

**Partially functional (source-verified).** Capacity clamping and the 5 L burn reserve are live, and no path can mint litres above capacity. The tool nevertheless silently truncates an overfill and returns `OK` instead of a specific rejection (D-03); `TANK_OVERFILL` is not registered as a result code. The alternative `order_input` diesel path ignores the 2,000 L yard capacity (D-05).

## Evidence matrix

| Check | Result | Evidence class | Exact source | Notes |
| --- | --- | --- | --- | --- |
| Engine clamps fill at capacity | pass | source-verified | `src/farmbench/engine/machinery.ts#refuelTank` | `litres = max(0, min(capacity, current + amount))`; the `withResult: true` overload reports `{ ok: false, code: TANK_OVERFILL_CODE, overflowL }`. |
| Tool rejects a full tank | pass | source-verified | `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` | `space <= 0` returns `TANK_FULL` with tank/capacity and enabling hint; no litres moved. |
| Tool rejects a top-up larger than remaining space | fail | source-verified | `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` | `fill = Math.min(litres, space)` then the call proceeds and returns `code: 'OK'` with the truncated `litres`. A 200 L fill into a 190 L tank returns 10 L and charges 10 L; the caller is not told via `TANK_OVERFILL`. (D-03) |
| Overfill cannot mint litres | pass | source-verified | `src/farmbench/engine/machinery.ts#refuelTank`, `#fuelBurnAgainstReserve` | All writes clamp; burn draws only `max(0, tank − 5)`. |
| 5 L reserve holds during field operation | pass | source-verified | `src/farmbench/engine/machinery.ts#FUEL_TANK_RESERVE_L`, `#fuelBurnAgainstReserve`; `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` | `fuelBurnAgainstReserve` returns `dry` when requested burn exceeds usable litres and leaves the tank at 5 L; the capability verdict returns `FUEL_EMPTY` when `fuelTankL <= 5`. |
| Reserve is observable | pass | source-verified | `src/farmbench/engine/machinery.ts#lowFuelReserveObservation`, `#FUEL_RESERVE_LOW_ALERT_CODE`; `src/farmbench/engine/observe.ts#buildObservation`; `get_machinery_status` | Observation publishes `fuelTankL`, `usableL`, `lowReserve`, `alertCode`; status publishes `fuelReserveL`, `usableFuelL`, `lowFuelReserve`, `coldStartRiskPct`, `inSetupHint`. |
| Yard tank capacity is enforced | partial | source-verified | `src/farmbench/tools/registry/machinery-logistics.ts#orderYardFuel`; `src/farmbench/tools/registry/inputs.ts` (`order_input`) | `refuel` (no machineId) checks `onHand + incoming + litres <= 2000` and returns `TANK_CAPACITY`; `order_input` does not — it can schedule up to 50,000 L. (D-05) |
| Overfill code is registered | fail | source-verified | `src/farmbench/engine/machinery.ts#TANK_OVERFILL_CODE`; `src/farmbench/tools/tool-codes.ts` | `TANK_OVERFILL` is absent from the registered result-code union; if the engine overload were wired to a handler, the dispatcher would throw on an unknown code. |

## Operational trace

| Layer | Source symbol / record |
| --- | --- |
| Public tool | `refuel` (`src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`, phase `M/A/E`); `get_machinery_status`; `get_observation` |
| Handler | `refuelToolEntry.invoke`; engine `refuelTank` |
| Mutation | `MachineState.fuelTankL`, `fuelCapacityL`, `winterDiesel`, `coldStartRiskPct`; `FUEL_RESERVE_LOW` notice |
| Tick / Night caller | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` draws burn with `fuelBurnAgainstReserve`; `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` gates dispatch and the scheduler pauses with `FUEL_EMPTY` |
| Observation | `get_observation.fuel.machines[]` (`fuelTankL`, `reserveL`, `usableL`, `lowReserve`, `alertCode`); `get_machinery_status.fuelReserveL`, `usableFuelL`, `lowFuelReserve`, `winterDiesel`, `coldStartRiskPct` |
| Ledger effect | Refuel fill posts `fuel_expense` vs `cash` (pump) or vs `inventory` (yard); burn on tankless machines posts `fuel` vs `cash`; no posting for an overfill attempt |
| Exact symbols | `src/farmbench/engine/machinery.ts#refuelTank`, `#TANK_OVERFILL_CODE`, `#FUEL_TANK_RESERVE_L`, `#YARD_TANK_CAPACITY_L`, `#fuelBurnAgainstReserve`, `#lowFuelReserveObservation`; `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` |
| Evidence class | source-verified |

## Gate decision

- **Observable and recoverable:** reserve, capacity and the next enabling tool (`refuel`) are disclosed; a full tank rejects with `TANK_FULL`.
- **Overfill contract:** failed — the tool accepts and truncates rather than rejecting specifically (D-03).
- **Reserve contract:** pass — the 5 L floor is enforced and published.

## Findings tied to this stage

- **D-03** (Medium) — silent overfill truncation; unregistered `TANK_OVERFILL`.
- **D-05** (High) — the alternate `order_input` diesel path bypasses the yard capacity.
