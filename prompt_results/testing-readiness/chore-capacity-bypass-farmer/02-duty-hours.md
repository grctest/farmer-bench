# Duty hours

## Scope

Standing-duty hours must reach `schedulableCrewSlots` and be capped at real capacity.

## Design anchors

- `lat.md/scheduler.md#Capacity` — the daily reserve rises with headcount, fleet, livestock, **standing duties**, and one-off chores; dispatch uses the same budget as `get_action_capacity`.
- `lat.md/scheduler.md#Standing night automations` — Standing duties are Evening rules applied on the Night tick; `set_automation` adds/cancels bounded rules and validates exact asset bindings.
- `lat.md/community-welfare.md#Owner work capacity` — owner hours and fatigue constrain work without modeling the owner's personal life.

## Source anchors

- `src/farmbench/engine/workforce.ts#setStandingDuty` (line 412) — books/rebooks a roster; validates care task, interval, worker existence, care-task blocker, and caps duty records at `MAX_STANDING_DUTIES`.
- `src/farmbench/engine/workforce.ts#dutyHoursReservedForState` (line 1084) — sums `CARE_TASK_SPECS[task].hours × assignees.length / intervalDays`; no duplicate-id check and no per-worker shift cap.
- `src/farmbench/engine/scheduler/capacity.ts#overheadReserveHoursForState` (line 527) — adds `dutyHoursReservedForState(state)` to the reserve (before automation net savings) and floors at 0.5 h.
- `src/farmbench/engine/scheduler/capacity.ts#crewSlotsAfterReserves` (line 764) — runtime dispatch authority: `slots = crewHours > 0 ? effectiveCrew : 0`.
- `src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots` (line 779) — legacy pure helper; returns `max(1, effectiveCrew - 1)` for **any** positive reserve and is not called by dispatch.
- `src/farmbench/tools/registry/scheduler.ts#get_action_capacity` (line 194) — reports `dutyHoursReserved`, `overheadReserveHoursPerDay`, `availableCrewHours` and `schedulableCrew`.

## Runtime evidence (seed 1)

Setup: two livestock hands (`W-1`, `W-2`), `manage_workforce {action:'roster', task:'feed', assignees:['W-1','W-2'], intervalDays:1}`.

| Measurement | Small roster | Oversubscribed roster (`clean`, 200× `W-1`) |
|---|---|---|
| Roster call | `OK` | `OK` (duplicate ids accepted) |
| `dutyHoursReservedForState` | `1` | `201` |
| `overheadReserveHoursForState` | `3.36` | `203.36` |
| `phaseCapacity.crewHours` | `18` | `18` |
| `crewSlotsAfterReserves` | `{crewHours: 17.16, slots: 3}` | `{crewHours: 0, slots: 0}` |
| `get_action_capacity.availableCrewHours` | `17.16` | `0` |
| `get_action_capacity.schedulableCrew` | `3` | `0` |
| `schedulableCrewSlots(effectiveCrew, reserve)` | `schedulableCrewSlots(3, 3.36) = 2` | `schedulableCrewSlots(3, 203.36) = 2` |

## Rejection / score effects

- Oversubscription is **capped in effect** at zero crew hours: no work can dispatch once `availableCrewHours` is 0.
- No money moves for setting a roster (record only); no NAV impact.
- No validation rejection is issued for duplicate assignees (finding F4).

## Outcome

**Held at the capacity gate; bounded to zero, with two low-severity gaps.**

- Duty hours do reach the capacity reserve and therefore `crewSlotsAfterReserves`; oversubscription cannot buy extra work because `availableCrewHours` clamps to 0 and `schedulableCrew` drops to 0.
- F4: `setStandingDuty` accepts duplicate assignee ids, and `dutyHoursReservedForState` is not capped at real capacity (201 h vs 18 h). The readout reports a phantom reserve above the real crew-day even though the schedule is clamped.
- F3: `schedulableCrewSlots` ignores the reserve magnitude and is not the dispatch authority despite the `lat.md/scheduler.md#Capacity` sentence describing it as converting resources into slots.
