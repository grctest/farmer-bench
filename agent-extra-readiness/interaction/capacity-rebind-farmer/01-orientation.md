# Stage 1 — Orientation

## Question

Before investing, can the agent see current capacity resources, dispatch slots, and idle capacity, and can it discover the enabling purchase tools?

## Intended contract (docs)

`lat.md/tools#Observations` says `buildObservation` projects farm truth into a compact agent view without leaking internals; `lat.md/tools#Tool registry` says one immutable catalog declares every tool, phase and schema. `lat.md/scheduler.md#Crew capacity caveat:65-67` states `capacityResourcesForState` derives real slots and that "`get_action_capacity` reports the same slots." `lat.md/tool-domains#Schema fallbacks:31-35` says generated schemas expose handler argument keys so native tool-callers can send real arguments. `lat.md/engine-support` and `lat.md/profit-opportunities` (via `lat.md/tools#Observations`) promise labelled opportunities with prerequisite tools.

## What works

- The `--seed 1` dispatcher probe called `get_observation` successfully and the returned view carries a `capacity` object with `active`, `queued`, `paused`, `machineSlots`, `crewSlots` (opening: `0,0,0,10,1`). `buildObservation` computes it from `capacityResourcesForState(state)` at `src/farmbench/engine/observe.ts#buildObservation:1111-1119` and publishes it at `:1224`; the type is declared at `:455-462`.
- `get_action_capacity` is registered in `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries:145-239` with phase `'*'` and returns `crew`, `effectiveCrew`, `machines`, `trucks`, `boundMachines`, `schedulableMachines`, `schedulableCrew`, `crewHours`, `overheadReserveHours`, `availableCrewHours`, queue depth and `ownerStatus`.
- All enabling tools are present in the live registry and reachable from a fresh session: `buy_machine` (`src/farmbench/tools/registry/machinery.ts:225`), `hire_worker` (`src/farmbench/tools/registry/labor.ts:75`), `get_contractor_market` / `hire_contractor` (`machinery.ts:763,806`), `start_work_order` and `activate_work_order` (`registry/scheduler.ts:243-278`). Probe `orientation.toolsPresent` was `true` for all six checked.
- `src/farmbench/engine/profit-opportunities.ts:219,231` lists `hire_worker` and `buy_machine` as labelled visible levers, so an agent that asks `get_profit_levers` is pointed at capacity actions.
- Fallback schemas expose the needed argument keys (`equipmentId`, `used`, `role`, `skill`, `machine_id`, `operator`, `orderId`) through `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`; the probe used those exact keys through `invokeTool` successfully.

## What is broken or missing for an AI agent

- **Two tool-visible capacity signals disagree on crew.** At opening both report 1, but after one hire `Observation.capacity.crewSlots` is `2` while `get_action_capacity.schedulableCrew` is `1` (probe `hireWorker.obsCapacity` vs `hireWorker.sameSession`). `Observation.capacity` publishes raw slots; the action tool publishes reserve-adjusted slots. A text-only agent cannot tell which one governs activation without reading source.
- **Idle capacity is only implicit.** `get_action_capacity` exposes `schedulableMachines` / `schedulableCrew` but no `idleMachineSlots` or `idleCrewSlots`; `Observation.capacity` exposes `active`/`queued`/`paused` counts. The agent must subtract bound counts itself (the probe did this via `boundMachines`).
- Contractor capacity is not in either view: `get_contractor_market` exists, but no capacity or opportunity field links contractor bookings to dispatch slots.

## Fix

1. Add `schedulableCrew` and `schedulableMachines` to `Observation.capacity` alongside raw `crewSlots` / `machineSlots`, with a short label distinguishing nominal from reserve-adjusted slots, so `buildObservation` and `get_action_capacity` cannot contradict each other.
2. Publish `idleMachineSlots = schedulableMachines - boundMachines` and an idle crew count directly in `get_action_capacity` data (`registry/scheduler.ts:205-237`) rather than making the agent derive them.

## Evidence citations

`src/farmbench/engine/observe.ts#buildObservation:1111-1119,1224`, `#Observation:455-462`; `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries:145-239`; `src/farmbench/tools/registry/machinery.ts:225,763,806`; `src/farmbench/tools/registry/labor.ts:75`; `src/farmbench/engine/profit-opportunities.ts:219,231`; `--seed 1` probe fields `orientation.obsCapacity`, `orientation.toolsPresent`, `hireWorker.obsCapacity`, `hireWorker.sameSession`.
