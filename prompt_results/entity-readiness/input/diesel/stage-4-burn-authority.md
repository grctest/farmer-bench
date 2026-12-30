# Stage 4 — Burn authority

Field operations must debit litres from the persisted tank at the documented per-hour rate, never from a caller quantity, and the cost must be correct for the machine's fuel regime.

## Verdict

**Partially functional (source-verified).** Burn is state-derived: hours come from scheduler progress/physics, the rate from the catalog `equipment.json#fuel_l_per_hour`, and litres are drawn from the persisted `fuelTankL` above the 5 L reserve. A caller cannot supply a burn quantity. The cost leg is wrong for tankless machines and the TMR mixer, where `postWorkOrderCosts` / `fuelConsumptionPosting` price per-operation burn at the delivered price (delivery fee + bulk tier), not the undelivered base (D-04).

## Evidence matrix

| Check | Result | Evidence class | Exact source | Notes |
| --- | --- | --- | --- | --- |
| Burn hours are engine-derived, not caller-supplied | pass | source-verified | `src/farmbench/engine/scheduler/index.ts#runScheduler`; `src/farmbench/engine/machinery-system.ts#workOrderFuelBurnL` | `workOrderFuelBurnL` uses `progressed.hours` from scheduler progress; no burn/quantity argument is read by work-order tools. |
| Fuel rate comes from catalog | pass | source-verified | `src/farmbench/engine/machinery-system.ts#fuelRateLPerHour`; `src/farmbench/catalog/data/equipment.json` | Reads `equipment.fuel_l_per_hour`; e.g. utility tractor 7 L/h, combine 14/26 L/h. |
| Burn is computed with uplifts, not caller multipliers | pass | source-verified | `src/farmbench/engine/machinery.ts#machineFuelBurnL`, `#terrainFuelUplift`, `#fuelQualityUpliftPct`; `#machineWeightFuelUpliftPct` | `hours × rate × (1 + calibration + terrain + quality)`; rounds to 2 decimals. |
| Burn debits the persisted tank only above reserve | pass | source-verified | `src/farmbench/engine/machinery-system.ts#createMachinerySystem`; `src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve` | On-board machines persist `fuelTankL: fuelDraw.tankAfterL`; a dry draw pauses the order and writes no wear. |
| Tankless machines still debit through the engine path | pass | source-verified | `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts` (`onBoardTank` branch); `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` (`POWER_UNIT_REQUIRED`) | Tractor-drawn implements have no tank; the scheduler bills the power-unit burn. |
| Cost of on-board fuel not double-booked | pass | source-verified | `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts` | When `machine.fuelTankL !== undefined`, `fuelCents` is 0 because refuel already expensed the load. |
| Burn cost is the undelivered price | fail | source-verified | `src/farmbench/engine/machinery.ts#deliveredFuelPriceCentsPerL`, `#fuelConsumptionPosting`; `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts` | Tankless burn uses `deliveredFuelPriceCentsPerL(burnLitres, quote)`, i.e. `(quote + 15) × (1 − tier(burnLitres))`. A 7 L/h hour is billed 945 c instead of 840 c at the 120 c/L base. TMR mixing uses the same helper. (D-04) |
| Consumption survives tick/year boundaries | pass (source) | source-verified | `src/farmbench/engine/machinery-system.ts#createMachinerySystem`; `src/farmbench/engine/state/invariants.ts` | `fuelTankL` is a persisted machine field; yearly rollover does not reset it. Runtime continuity not re-probed. |

## Operational trace

| Layer | Source symbol / record |
| --- | --- |
| Public tool | Field-work and scheduling tools that create/activate/start work (`plant_field`, `spray_field`, `harvest_field`, `start_work_order`, `activate_work_order`); `refuel` for pre-operation fuel; `mix_tmr` for the TMR mixer |
| Handler | `src/farmbench/engine/scheduler/index.ts#runScheduler` (via the `scheduler` tick system) and `src/farmbench/tools/registry/inputs.ts` (TMR action) |
| Mutation | `MachineState.fuelTankL` decrement; `fuelTankL` persisted in machine state; dry draw sets order pause via scheduler/capability gate |
| Tick / Night caller | `createStandardSystems` wires the `scheduler` slot (`runScheduler`, `postWorkOrderCosts`) before `machinery` (`createMachinerySystem`, `workOrderFuelBurnL` + `fuelBurnAgainstReserve`); `workOrderFuelBurnL` is shared by both |
| Observation | `get_machinery_status` per-machine fuel fields; `get_observation.fuel.machines[]` and `lowReserveCount`; `FUEL_RESERVE_LOW` notice; `FUEL_EMPTY`/`COLD_START_REFUSED` rejections name `refuel` |
| Ledger effect | Tankless burn: debit `fuel`, debit `repairs` (wear), credit `cash` via `applyEffects` in `postWorkOrderCosts`; on-board burn: wear only (fuel already expensed at refuel); TMR: `fuelConsumptionPosting` debits `fuel`, credits `inventory` |
| Exact symbols | `src/farmbench/engine/machinery-system.ts#workOrderFuelBurnL`, `#fuelRateLPerHour`; `src/farmbench/engine/machinery.ts#machineFuelBurnL`, `#fuelBurnAgainstReserve`; `src/farmbench/engine/scheduler/index.ts#runScheduler`, `#postWorkOrderCosts`; `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` |
| Evidence class | source-verified |

## Gate decision

- **Effective:** partial — litres are genuinely state-derived and drawn from the persisted tank; the cost authority is wrong for the tankless/TMR regime (D-04).
- **Observable:** pass — tank level, reserve and `refuel` recovery are published.
- **Caller authority:** pass — no caller burn quantity reaches the engine.

## Findings tied to this stage

- **D-04** (High) — tankless and TMR burn priced with the delivery fee and a per-operation bulk tier.
