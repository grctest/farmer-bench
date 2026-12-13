# Stage 5 - Field conditions and wear

Verdict: **Partial** (source-verified).

## Evidence matrix

| Gate | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Mud 2.5x / frost 1.6x / forced 1.5x | `src/farmbench/engine/machinery.ts#weatherWearMultiplier`; `src/farmbench/engine/machinery-system.ts#workWeatherContext` | source-verified | Pass |
| Cold-season 4x | `#COLD_WEAR_MULTIPLIER` | source-verified | Pass |
| Grounding below 40 | `#machineGrounded`, `#GROUNDED_CONDITION`; order paused and no wear | source-verified | Pass |
| 5 L/h from loader's 70 L tank | `skid_loader.fuel_l_per_hour: 5`, `fuel_capacity_l: 70`; `#machineFuelBurnL`; draw only for `isPowerUnit`; `postWorkOrderCosts` debits `order.machineId` | source-verified | Pass |
| Forks have no catalog tank | row `fuel_capacity_l: null` | source-verified | Pass |
| Forks fleet record has no tank | `src/farmbench/tools/registry/machinery.ts#loaderFuelStamp` + `#defaultFuelCapacityL('loader')` = 70 L | source-verified | **Fail** |
| Wear applies to the working implement | `createMachinerySystem` wears `workingMachineId` | source-verified | Pass |
| Overload wear reachable | `#applyMachineWear` accepts `loadT`; no order carries it | source-verified | **Fail (dead input)** |

## Trace

Scheduler progress -> `workOrderFuelBurnL`/`postWorkOrderCosts` ->
`createMachinerySystem` -> `applyMachineWear` -> `withRecomputedResale` ->
grounded pause -> observation -> repair.

## Gaps

- `EQ-M2` (Medium): phantom tank/cold-start state.
- Overload uplift dead until `EQ-H1` is fixed.
