# Stage 2 - Shared capacity

`capacityResourcesForState` must expose one finite pool of hands, fleet hours and power so a second enterprise's work order really competes with the first.

## Trace

- **Exposed.** `get_action_capacity` / capacity truth views read `capacityResourcesForState`; `get_power_status` reads the power seam; worker tools read `dailyLaborCycle`.
- **Reachable.** The pool is derived from persisted state each phase: crew `1 + employed workers`, machines from the delivered/serviceable fleet minus grounded units, trucks from serviceable truck machines, night lights from the installed lighting control, and fatigue/slip from owner wellbeing.
- **Executed.** `phaseCapacity` converts the pool into crew/machine/truck hours for the phase window and daylight. The scheduler binds orders against this one budget (`availableSlotsFor`, `crewSlotsAfterReserves`), and `parlorHoursForState` reserves dairy milking hours from the same crew budget before other enterprises can use them.
- **Effective.** A dairy parlor reserve, a flower harvest crew and an apiary chore all draw down the same `remainingCrewHours`; machine and truck slots are likewise single-count. Power is one `installedAutomationLoadKw` total against one generator capacity.
- **Observable.** `capacityTruthView` publishes crew hours, chore reserve, slots, dispatch slots and the governing constraint.
- **Settled.** Capacity itself posts no cash; wages and fuel post when consumed.

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Persisted state | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- |
| One pool | capacity readout | `capacityResourcesForState` | derived only | labour, machinery, wellbeing | [[src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState]] | source-verified |
| Phase hours | capacity readout | `phaseCapacity` | derived only | clock, daylight | [[src/farmbench/engine/scheduler/capacity.ts#phaseCapacity]] | source-verified |
| Labour cycle | worker actions | `dailyLaborCycle` | fatigue, overtime pay | workers | [[src/farmbench/engine/labor-system.ts#dailyLaborCycle]] | source-verified |
| Dairy reserve | milking | `parlorHoursForState` | crew reserve | herd, machines | [[src/farmbench/engine/scheduler/capacity.ts#parlorHoursForState]] | source-verified |
| Power pool | `get_power_status` | `installedAutomationLoadKw` | - | automation assets, power | [[src/farmbench/engine/power-system.ts#installedAutomationLoadKw]] | source-verified |

## Findings in this stage

- **TESC-02 (Low):** `DEFAULT_CAPACITY_RESOURCES.crew = 2` is dead: `capacityResourcesForState` always returns `crew: 1 + employed`, ignoring a caller-supplied `base.crew`. Callers with no labour seam silently get one hand, not the published default.

## Result

**Fully functional for contention.** There is exactly one pool; enterprises compete rather than each getting an independent budget. Not runtime-probed.
