# Stage 1 - Orientation

Does the agent see available machine/labor capacity before placing an order?

## What works

- `get_action_capacity` (`src/farmbench/tools/registry/scheduler.ts:193-230+`) returns the current phase capacity after overhead, standing-duty, milking and chore reserves, with queue depth and schedulable crew. It derives resources from live state and the equipment catalog (`:199-204`).
- The observation carries a `capacity` block `{active, queued, paused, machineSlots, crewSlots}` (`Observation.capacity`, `src/farmbench/engine/observe.ts:2293-2300`), plus crew/contractor views and `availableTools` in every envelope (`src/farmbench/runner/dispatcher.ts:692-740`).
- The prompt names the round budget and phase each round (`src/farmbench/providers/prompt.ts:622`), and the work-order views add gate truth (`daylightLegal`, automation load, machine service due, operator qualification) to each order (`src/farmbench/engine/observe-views.ts:1635-1685`).
- `lat.md/scheduler.md#Capacity` documents the resource model (crew = 1 + employed, machines from the serviceable fleet, trucks from grain trucks, reserve floor).

## What is broken or missing

- **`FB-04-01` (Low): the capacity the agent sees is not always the capacity the session uses.** `get_action_capacity` passes `context.catalog.equipment`, but the dispatcher's session-level `capacityResources` (handed to every activation tool) and the observation gate view call `capacityResourcesForState` without a catalog (`src/farmbench/runner/dispatcher.ts:408,1460`; `src/farmbench/engine/observe-views.ts:1663`). With a yard-only construct implement owned, those paths count it as a field machine while `get_action_capacity` and the scheduler do not - two different answers to "how many machine slots do I have?".
- The observation's `capacity` block is counts only; it does not say which machines/operators are free or why an order is queued, so an agent must call `get_action_capacity` and `get_work_orders` to attribute a QUEUED order.

## How to fix

- Pass `session.run.catalog.equipment` in the dispatcher's `capacityResourcesForState` calls and in the observation gate view (`FB-04-01`).
- Add `queuedReasons` (e.g. `phase_capacity`, `seed_shortfall`, `truck_slots`) to the capacity block so a queue entry is self-explaining.

## Evidence

- `src/farmbench/tools/registry/scheduler.ts:193-230`; `src/farmbench/engine/observe.ts:2293-2300`; `src/farmbench/engine/observe-views.ts:1635-1685`; `src/farmbench/runner/dispatcher.ts:408,692-740,1460`; `src/farmbench/providers/prompt.ts:622`.
- `lat.md/scheduler.md#Capacity`.
- Runtime: not re-probed.
