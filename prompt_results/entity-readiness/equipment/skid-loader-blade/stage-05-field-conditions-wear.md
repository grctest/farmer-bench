# Stage 5 - Field conditions and wear

Verdict: **Partial** (source-verified). Mud/frost/forced-site wear, cold-season
wear, grounding and loader fuel draw are live; the blade's phantom 70 L tank and
the unreachable overload input are the gaps.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Mud 2.5x / frost 1.6x / forced 1.5x | `src/farmbench/engine/machinery.ts#weatherWearMultiplier`; context from `src/farmbench/engine/machinery-system.ts#workWeatherContext` | source-verified | Pass |
| Cold-season 4x wear | `#COLD_WEAR_MULTIPLIER` in `createMachinerySystem` | source-verified | Pass |
| Grounding below condition 40 | `#machineGrounded`, `#GROUNDED_CONDITION`; order paused, no wear while grounded | source-verified | Pass |
| 5 L/h from the loader's 70 L tank | `skid_loader.fuel_l_per_hour: 5`, `fuel_capacity_l: 70`; `#machineFuelBurnL`; fuel draw only for `isPowerUnit`; `postWorkOrderCosts` debits `order.machineId` | source-verified | Pass |
| Blade has no tank in catalog | `skid_loader_blade.fuel_capacity_l: null` | source-verified | Pass |
| Blade fleet record has no tank | `src/farmbench/tools/registry/machinery.ts#loaderFuelStamp` + `#defaultFuelCapacityL('loader')` = 70 L, `winterDiesel:false` | source-verified | **Fail** |
| Wear applies to the working implement | `createMachinerySystem` wears `workingMachineId` (configured attachment with a fleet record) | source-verified | Pass |
| Overload wear reachable | `#applyMachineWear` accepts `loadT`, but orders never carry it (`EQ-H1`) | source-verified | **Fail (dead input)** |

## Trace

Scheduler progress -> `workOrderFuelBurnL` + `postWorkOrderCosts` ->
`createMachinerySystem` -> `applyMachineWear` -> `withRecomputedResale` ->
grounded/paused order -> observation -> repair/maintenance.

## Gaps

- `EQ-M2` (Medium): phantom tank/cold-start state on the blade.
- Overload uplift only reachable once `EQ-H1` is fixed.
