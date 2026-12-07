# Stage: scheduler capacity vs contractor capacity

Docs: `lat.md/scheduler.md#Capacity`, `lat.md/machinery-labor.md#Contractor capacity`
(which states: "See [[scheduler#Capacity]] for how the resulting crew days are consumed").

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `get_action_capacity` derived from `capacityTruthView` (`capacity.ts:707`) |
| Reachable | Yes | dispatch and reporting both call `capacityResourcesForState` (`capacity.ts:326`) |
| Executed | Yes | `phaseCapacity` multiplies window hours by crew/machine/truck (`capacity.ts:432-478`) |
| Effective | **No for contractor** | capacity inputs are hands and owned fleet only |
| Observable | Yes | shortage notice suggests `hire_contractor` (`scheduler/index.ts:1279-1286`) |
| Settled/durable | n/a | capacity is derived, not persisted |
| Repeatable/economical | n/a | |

## Per-stage trace

- **Tool/schema:** `get_action_capacity`.
- **Handler/engine:** `capacityResourcesForState` sets
  `crew = 1 + employed`, machines from the serviceable delivered fleet,
  trucks from serviceable `grain_truck` units (`capacity.ts:326-389`). There is
  no contractor term anywhere in this function or in `phaseCapacity`.
- **Scheduler/Night caller:** `createSchedulerSystem` derives resources once
  per tick (`scheduler/index.ts`, per `lat.md/scheduler.md#Scheduling loop`).
- **Persisted state/invariants:** contractor crew-days live in
  `state.scheduled` bookings, not in capacity resources.
- **Observation/alert:** `get_action_capacity` publishes
  `choreHoursReserved`, `slots`, etc., but no contractor slots.
- **Ledger/NAV:** n/a.
- **Source symbol:** `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`,
  `#schedulableCrewSlots`, `#phaseCapacity`.
- **Evidence class:** source-verified.

## Finding

The documented promise that contractor crew-days are consumed through
scheduler capacity is not implemented. In practice contractor work bypasses
the scheduler entirely: the `hire_contractor` handler applies the field
effect inline with synthetic completed orders (`hire-contractor.ts:948-1084`)
and never enqueues a schedulable order. So a zero-machine farm can still get
work done, but `get_action_capacity` will report zero machine/crew slots and
does not represent the contractor path the agent is actually using. See
F-09-01.

Truck-slot bounds (`trucks` from the serviceable fleet) still apply to
owned-fleet haul/transport; contractor hauling is recorded-only and does not
bind an owned truck slot (`hire-contractor.ts:785-829`).
