# Stage 3 — Best and worst field conditions

**Stage verdict: Fully functional**

## Claim under test

Best cultivation is at workable moisture/level surface/manageable residue; the worst is waterlogged, crusted or frozen ground. `machineGrounded`/`GROUNDED_CONDITION` and trafficability gates refuse a wet or frozen `till` order; `weatherWearMultiplier` mud ×2.5, frozen ×1.6, forced ×1.5 apply when forced; the agent sees moisture/trafficability before committing.

## Evidence matrix

| Aspect | Finding | Exact source symbol / file | Evidence class |
|---|---|---|---|
| Mud wear ×2.5 | `MUD_WEAR_MULTIPLIER=2.5`, applied when `waterFraction ≥ 0.85` | `src/farmbench/engine/machinery.ts#weatherWearMultiplier` (~L158-202) | source-verified |
| Frozen wear ×1.6 | `FROZEN_WEAR_MULTIPLIER=1.6`, applied when `temperatureC < 2` or `freezing` | same | source-verified |
| Forced work ×1.5 | `FORCED_WORK_WEAR_MULTIPLIER=1.5` multiplies base when `trafficOverride` | same (~L199-201) | source-verified |
| Fuel uplift on bad ground | `terrainFuelUplift`: mud +0.15, frozen +0.05, forced +0.10 | `machinery.ts#terrainFuelUplift` (~L204-224) | source-verified |
| Live weather context | `workWeatherContext(state, seed, clock, fieldId, trafficOverride)` derives water/temperature/trafficability from state and feeds `applyMachineWear` and fuel burn | `src/farmbench/engine/machinery-system.ts` (~L360-408) | source-verified |
| Grounded condition | `GROUNDED_CONDITION=40`; `machineGrounded` = `condition < 40` | `machinery.ts#GROUNDED_CONDITION`, `#machineGrounded` (~L651, ~L722) | source-verified |
| Trafficability gate at order creation | `workWindowGateForOrder(state, operation, isTrafficable(field.soil) || trafficOverride)` refuses with weather/field code | `src/farmbench/tools/registry-work-orders.ts` (~L1056-1069) | source-verified |
| Trafficability gate at scheduler | `!field.trafficable && !trafficOverride` pauses/refuses; work-window gate re-applies weather | `src/farmbench/engine/scheduler/index.ts` (~L601-606, ~L971-979, ~L1249) | source-verified |
| Cold-start refusal in freezing | `machineCapabilityVerdict` returns `COLD_START_REFUSED` for an un-winterised fuelled machine when `coldStartFailureRisk(false, isFreezingSeason(...))>0` | `src/farmbench/engine/scheduler/machine-capability.ts` (~L266-289) | source-verified |
| Agent sees moisture/trafficability | `buildObservation` publishes `trafficable`, `trafficableReason`, `trafficableSourceTick`, `trafficabilityByFieldId`; field views carry soil moisture | `src/farmbench/engine/observe.ts` (~L1037-1041, ~L1169, ~L3080-3094, ~L4439) | source-verified |
| Wet-compaction smear | `compactionAfterPass` wfps >0.85 adds +0.15 wet base; retained in the unscaled base so bad conditions bite | `src/farmbench/engine/crop-operations.ts#compactionAfterPass` (~L448-460); `applyFieldOperationCompletion` (~L1898-1904) | source-verified |

## Full trace

- **Public tool / action.** `start_work_order {operation:'till', fieldId, trafficOverride?:boolean, depthCm, passes}`; optional `trafficOverride` accepts priced mud/frozen work. `get_observation`/`get_field_status` disclose trafficability and moisture.
- **Registration/availability.** `start_work_order` in `schedulerToolEntries`; `get_observation` in `observeToolEntries`; single registration each.
- **Handler → engine mutation.** At creation `planTillEffect` validates depth/passes and stamps `trafficOverride` into `till_soil` effect; `workWindowGateForOrder` refuses locked windows. At Night, `workWeatherContext` supplies `MachineWeatherContext` to `applyMachineWear` so mud/frozen/forced multipliers change condition and engine hours; `terrainFuelUplift` changes tractor burn.
- **Scheduler/Night.** `scheduler/index.ts` pauses a `till` order on a non-trafficable field unless override; the cold-start and fuel-empty gates live in `machineCapabilityVerdict`.
- **Persisted state / invariants.** `machine.mudWorkHours` and `weatherWearDeltaPct` are stamped when multiplier >1 (`applyMachineWear` ~L286-293); field compaction/soil state persisted by `applyFieldOperationCompletion`. Invariants re-check work orders and machines post-invoke.
- **Observation.** `FIELD_NOT_TRAFFICABLE → end_day`, `COLD_WET_RISK`, `FUEL_GELLING_RISK → refuel`, `MACHINE_COLD_EXPOSURE → lay_up_machine` (`observe-alerts.ts#NOTICE_TOOL_BY_CODE`, ~L1805).
- **Ledger/NAV.** No cash posts on refusal; forced work changes wear/fuel only through the live wear/fuel paths (no caller-set multiplier).
- **Recovery.** Wet/frozen → wait or `end_day`; broken → `repair_machine`; forced work is an explicit opt-in with disclosed extra wear/fuel.

## Rejection codes verified

`FIELD_NOT_TRAFFICABLE`, `LIGHTNING_WINDOW`, `COLD_START_REFUSED`, `FUEL_EMPTY`, `FUEL_REQUIRED`, `MACHINE_OUT_OF_SERVICE`, `MACHINE_GROUNDED`, `TILLAGE_SYSTEM_CONFLICT`. Non-destructive; each names an enabling tool where applicable.

Back to [index](README.md).
