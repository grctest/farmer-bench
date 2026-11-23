# Stage 1 — Orientation

## Question

Does the agent see crew hours, truck slots and the per-phase overhead reserve before placing orders?

## Intended contract (docs)

`lat.md/tools.md#Observations` says `buildObservation` projects a compact truth view "without leaking internal or operator-only state," and `lat.md/machinery-labor.md#Hiring, morale, and comp` says hiring determines available crew. `lat.md/scheduler.md#Capacity` states the per-phase overhead reserve holds back a minimum reserve from each phase, and `lat.md/scheduler.md#Crew capacity caveat` says `get_action_capacity` reports the same slots. The intended orientation is: read the observation (or call `get_action_capacity`) and see the binding limits before committing orders.

## What works

- `get_action_capacity` is a **live, reachable tool**: declared in `src/farmbench/tools/registry/scheduler.ts:145-240` with `phase: '*'`, spread into `TOOL_REGISTRY` at `src/farmbench/tools/registry.ts:127`, resolved by `findTool` (`:447`) and dispatched through `invokeTool`. The `--seed 1` probe called it in `morning` and got `ok: true` (`probes/out-orientation.json`).
- The tool result exposes the binding numbers explicitly: `crewHours: 6`, `overheadReserveHours: 1.36`, `availableCrewHours: 5.66`, `crew: 1`, `machines: 10`, `trucks: 1`, `schedulableCrew: 1`, `schedulableMachines: 10` (`probes/out-orientation.json`). These are computed by live helpers, not hard-coded (see Stage 2).
- The tool's own description (`registry/scheduler.ts:153-154`) names "overhead reserve held back, queue depth and schedulable crew," so a text-only agent can discover it.

## What is broken or missing for an AI agent

- **The automatic observation hides every binding field.** `buildObservation`'s `capacity` view is built at `src/farmbench/engine/observe.ts:1866-1876` and publishes only `{ active, queued, paused, machineSlots, crewSlots }`. The `--seed 1` probe serialized the observation: `observationHasReserveFields` is `false` for `overheadReserveHours`, `availableCrewHours`, `schedulableCrew` and `truckSlots`. An agent that only reads its per-round observation sees `crewSlots: 1` and `machineSlots: 10` — neither the reserve, the reserve-adjusted hours, nor the reserve-held slot bound, nor the truck cap.
- **The agent must know to spend a tool round on a second call.** `lat.md/tools.md#Observations` presents the observation as the ground truth; nothing in it points to `get_action_capacity`. Provider prompt cheat-sheets (`lat.md/providers.md#Prompt module`) enumerate common farming mutations but not a "check capacity first" step for this lens.
- **Truck slots are invisible in the observation** even though `get_action_capacity` reports `trucks: 1` and the scheduler enforces a truck bound (Stage 5/7).

## Fix

1. Extend the `capacity` view in `src/farmbench/engine/observe.ts#buildObservation:1868-1876` with `overheadReserveHours`, `availableCrewHours`, `schedulableCrew`, `truckSlots` and `boundTruckSlots`, derived from the same `capacityResourcesForState` / `resolveOverheadReserveHours` helpers the tool uses.
2. Add a one-line `enablingTool: 'get_action_capacity'` hint to the capacity view so a text-only agent knows a deeper read exists.

## Evidence citations

`src/farmbench/tools/registry/scheduler.ts:145-240`, `src/farmbench/tools/registry.ts:127,447`, `src/farmbench/engine/observe.ts:1866-1876`; `--seed 1` probe fields `actionCapacity`, `observationCapacity`, `observationHasReserveFields`, `observationTopKeys` in `probes/out-orientation.json`.
