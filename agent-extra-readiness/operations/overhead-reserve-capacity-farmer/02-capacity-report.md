# Stage 2 — Capacity report

## Question

Does `get_action_capacity` report the same slots the scheduler can bind?

## Intended contract (docs)

`lat.md/scheduler.md#Crew capacity caveat`: "`DEFAULT_CAPACITY_RESOURCES` is the floor and `get_action_capacity` reports the same slots. Crop-work tools bind a runnable machine/operator or queue work." `lat.md/scheduler.md#Capacity` names `phaseCapacity`, `availableCrewHours`, `schedulableCrewSlots` and `overheadReserveHoursForState` as the conversion from resources to schedulable slots. The guarantee is report/bind parity.

## What works

- The tool recomputes live state rather than echoing constants: `get_action_capacity` calls `capacityResourcesForState(state, context?.capacityResources ?? DEFAULT_CAPACITY_RESOURCES)` at `src/farmbench/tools/registry/scheduler.ts:156-159`, then `phaseCapacity` (`:160`), `resolveOverheadReserveHours` (`:161`).
- At seed 1 the reported numbers match the helpers exactly: probe field `helperEcho.reportedMatchesHelper: true` for `crewHours`, `availableCrewHours` and `schedulableCrew` (`probes/out-orientation.json`).
- The **booking gate** uses the same helper: `activateOperationWorkOrder` calls `schedulableCrewSlots(effectiveCrew, reserveHours)` at `src/farmbench/tools/registry-work-order-activation.ts:700-704` and queues when `boundOperatorIds(otherOrders).length >= schedulableCrew` (`:711-723`). The `--seed 1` booking probe confirmed the third activation is `queued` with `pausedReason: phase_capacity` (`probes/out-booking-gate.json`).

## What is broken or missing for an AI agent

- **Report/bind parity holds only on the booking path.** The tick's auto-dispatch does not call `schedulableCrewSlots` at all: `runScheduler` computes `availableSlots` from `effectiveResources.crew - boundOperatorIds(...)` at `src/farmbench/engine/scheduler/index.ts:326-332`, and `availableSlotsFor` uses `resources.crew - usedOperators` at `:687-696`. With `crew 3 / reserve 2.36` the tool reports `schedulableCrew: 2` while auto-dispatch binds 3 operators (`probes/out-crew-slots.json`, `overBindsReportedSchedulableCrew: true`). The agent's comparison of reported vs real bound is therefore invalid on the dominant dispatch path.
- **`crewHours` is reported raw next to reserve-adjusted fields.** `registry/scheduler.ts:211` publishes `capacity.crewHours` (6h at opening) while `:214` publishes `availableCrewHours` (5.66h). An agent that anchors on the headline `crewHours` over-books by the reserve share; the field name does not signal that it is unreserved.
- **Truck parity is trivially true but uninformative:** both the tool (`registry/scheduler.ts:218`, `trucks: resources.trucks`) and `runScheduler` (`scheduler/index.ts:504`, `trucks ?? 1`) use the same value — `1` — because it is never derived from the fleet (Stage 6).

## Fix

1. Make the auto-dispatch path bind through `schedulableCrewSlots` (use the reserve-adjusted crew count at `scheduler/index.ts:264,326-332,687-696,757`), restoring true report/bind parity.
2. Rename the raw field to `rawCrewHours` (or add `crewHoursIsUnreserved: true`) so the agent cannot mistake it for the usable budget, while keeping `availableCrewHours` as the reserve-adjusted figure.

## Evidence citations

`src/farmbench/tools/registry/scheduler.ts:156-161,211-224`, `src/farmbench/tools/registry-work-order-activation.ts:700-723`, `src/farmbench/engine/scheduler/index.ts:264,326-332,504,687-696,757`; `--seed 1` probes `out-orientation.json` (`helperEcho`), `out-crew-slots.json`, `out-booking-gate.json`.
