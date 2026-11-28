# Stage 1 — Orientation

**Status: WORKS (one notice gap).** Status and capacity tools surface condition and slots.
*Evidence: runtime-probed + source-verified.*

`lat.md/machinery-labor.md#Machinery wear` and `lat.md/scheduler.md#Capacity` promise
state-derived condition, grounding and serviceable-fleet slots. (committed-artifact)
Seed-1 probe: `capacityResourcesForState(opening)` returned
`{crew:1, machines:11, trucks:1, ...}` for an 11-machine fleet. `get_machinery_status`
and `get_action_capacity` are registered and routed; `buildObservation` includes a
`capacity` slice with `machineSlots`. *runtime-probed + source-verified.*

Gap: notices with code `MACHINE_GROUNDED` (emitted at `machinery-system.ts:510`) are absent
from `NOTICE_TOOL_BY_CODE` (`observe-alerts.ts:2214-2315`), so unlike
`MACHINE_BREAKDOWN → repair_machine` (2230) they carry no enabling tool.
