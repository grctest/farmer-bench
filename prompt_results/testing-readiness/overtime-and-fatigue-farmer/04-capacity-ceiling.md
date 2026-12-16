# Capacity ceiling and crew slots

Covers `lat.md/scheduler.md#Capacity` (committed-artifact) against source (source-verified).

## Crew slots

`schedulableCrewSlots(effectiveCrew, reserveHoursPerDay)`
(`src/farmbench/engine/scheduler/capacity.ts:759`) validates non-negative inputs, returns 0
for no crew, returns the crew count when there is no reserve, and otherwise returns
`max(1, effectiveCrew − 1)`: one slot is held back for overhead work.

## Capacity derivation

`capacityResourcesForState` derives crew from `1 + employed hands`, machines from the
serviceable delivered fleet, and trucks strictly from serviceable grain trucks; the
`DEFAULT_CAPACITY_RESOURCES` floor is never a phantom slot. `phaseCapacity` multiplies
window hours by those counts, and `overheadReserveHoursForState` allocates the daily reserve
across phases. `fatigueCapacityMultiplier` floors the multiplier at 0.5 with grounded units
excluded first.

## Observed outcome

Overtime cannot bypass crew capacity: a worker beyond the daily band or an exhausted hand
is not schedulable, and the reserve is held back before dispatch. `get_action_capacity`
reports the same numbers the dispatcher uses.
