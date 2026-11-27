# Stage 1 — Orientation

## Question

Does the agent see available machine/labor capacity before placing an order, and are the enabling tools exposed on the public surface?

## Intended contract (docs)

`lat.md/tools.md#Observations` says `buildObservation` exposes work orders, readiness, and capacity so an agent can act; `lat.md/scheduler.md#Crew capacity caveat` (lines 63–68) says `get_action_capacity` reports the same slots as `capacityResourcesForState`. `lat.md/tool-domains.md#Work-order tools` (lines 25–29) names create/activate handlers, and `lat.md/tool-domains.md#Schema fallbacks` (lines 31–35) says high-traffic tools expose their binding arguments so native tool-callers can send real values.

## What works

- `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation:1868,1981`) publishes a `capacity` view built from `capacityResourcesForState`. The `--seed 1` probe found `observationHasCapacity: true` and `capacity: {active:0, queued:0, paused:0, machineSlots:10, crewSlots:1}` on the opening farm (`probes/out-opening.json`).
- `get_action_capacity` is live and provider-visible: the dispatcher probe (`probes/out-orientation.json`) found `registryHas` and `providerVisible` both true for `get_action_capacity`, `plant_field`, `activate_work_order`, and `get_work_orders`. Its handler (`src/farmbench/tools/registry/scheduler.ts:155-238`) returns `machines`, `schedulableMachines`, `crew`, `schedulableCrew`, `boundMachines`, `queued`, and per-order resume telemetry.
- The fallback schema does carry the load-bearing arguments: `machineId`/`machine_id`, `operator`/`operatorId`, `seedUnits`/`seed_units`, `frostOverride`, `fieldId`/`field_id` are all present in `plant_field`'s 479-key schema (`probes/out-orientation.json`), so a native tool-caller can express a binding.
- A `QUEUED` order is visible after creation: `get_action_capacity` reported `queued:1` and the observation `capacity.queued:1` in `probes/out-settlement.json`.

## What is broken or missing for an AI agent

- **The published `plant_field` description is the opposite of the code.** `src/farmbench/tools/registry/field-work.ts:154` tells the agent: "Pass both `machine_id` and `operator` to activate it; without both it stays proposed and the scheduler never runs it." The `--seed 1` probe `probes/out-noargs.ts` called `plant_field` with neither argument and got `OK`, `workOrderStatus:'active'`, machine `chisel_plow_12ft`, and a 48334c seed charge. The live path (`createPlantingWorkOrder:758-760` → `maybeActivateCropWorkOrder:1463` with `requireRunnable:true` → `bindRunnableCropWorkOrder:269`) auto-binds or queues; it never leaves a charged proposed order. An agent that follows the description will mispredict whether its order runs.
- **`get_action_capacity` is not marked `readOnly`** (`src/farmbench/tools/registry/scheduler.ts:146-155` has no `readOnly:true`), so this orientation read consumes a phase round exactly like a mutation. That is the trigger for the stale-envelope defect in Stage 5 / finding F4.

## Fix

1. Rewrite the `plant_field` description in `field-work.ts:154` to state that omitting `machine_id`/`operator` auto-binds a free machine/operator or queues the order, and state precisely when seed is charged.
2. Mark `get_action_capacity` (and other `get_*` capacity reads) `readOnly: true` so orientation does not consume interaction budget or trigger phase-closure side effects.

## Evidence citations

`src/farmbench/engine/observe.ts#buildObservation:1868,1981`; `src/farmbench/tools/registry/scheduler.ts:146-155,155-238`; `src/farmbench/tools/registry/field-work.ts:149-154`; `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`; `--seed 1` probes `out-opening.json`, `out-orientation.json`, `out-noargs.json`, `out-settlement.json`.
