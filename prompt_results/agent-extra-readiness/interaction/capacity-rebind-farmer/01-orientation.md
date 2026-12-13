# Stage 1 - Orientation: can the agent see capacity and purchase tools before investing?

## Design intent

Before buying a machine or hiring a hand the agent should see its current
capacity resources, the dispatch slots per phase, idle capacity, and the
enabling purchase tools.

## What the code does

- `Observation.capacity` reports `active`, `queued`, `paused`, `machineSlots`,
  `crewSlots` (`src/farmbench/engine/observe.ts:2262-2274`), built from
  `capacityResourcesForState(state)` in `src/farmbench/engine/observe-views.ts:4667`.
- `get_action_capacity` (`src/farmbench/tools/registry/scheduler.ts:199-211`)
  computes `capacityResourcesForState(state, ...)` then `phaseCapacity` and
  returns the phase window, field hours, crew/machine/truck hours.
- `hire_worker` is in the advertised tool set when external labour is enabled
  (`src/farmbench/tools/registry/labor.ts:316-322`;
  `externalLaborAllowed` defaults true unless the run config disables it,
  `src/farmbench/engine/labour-management.ts:154-156`), and `buy_machine` is
  always advertised (`src/farmbench/tools/registry/machinery.ts:848`).
- Profit opportunities include `bootstrap_crew` and `bootstrap_machine`
  (`src/farmbench/engine/profit-opportunities.ts:230-247`).

## What works

Resources, slots and hours are readable before purchase, from live state, and
both purchase tools are discoverable. Nothing requires a hidden unlock.

## What is broken or missing

- The capacity readout is a *current* snapshot; it does not show what a
  prospective purchase would add. The agent must reason from the machine/worker
  counts itself (the machinery shop and hire market quote prices, not slot deltas).
- A purchased machine is counted only after delivery (stage 5, F2), and the
  capacity view does not distinguish "owned but not delivered" from "delivered".
  `get_machinery_status` does expose `availableYearIndex`/`availableDay`
  (`src/farmbench/tools/registry/machinery.ts:734-735`), but the capacity tool
  does not link them.

## How to fix

Add an optional `prospective` block to `get_action_capacity` that recomputes with
one extra machine/worker (pure `capacityResourcesForState` + `phaseCapacity` on a
projected state), and include undelivered machines in the machinery readout with
their arrival day.

## Runtime status

Not re-probed.
