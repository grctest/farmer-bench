# Stage 7 — Overload probe

## Question

With more orders than slots, does the scheduler queue rather than over-bind?

## Intended contract (docs)

`lat.md/scheduler.md#Scheduling loop` and `lat.md/tool-domains.md#Work-order tools`: crop-work tools "bind a runnable machine/operator or queue work," and `lat.md/scheduler.md#Carry-over and resume` says queued orders wait for free slots. `lat.md/scheduler.md#Capacity` says the reserve deliberately holds a slot back so "filling every nominal slot queues instead of silently succeeding."

## What works

- **The booking gate queues.** With two operators bound and `schedulableCrew 2`, the third activation returns `OK` but the order is `queued` with `pausedReason: phase_capacity` and both bindings cleared (`probes/out-booking-gate.json`, `heldBackOneSlot: true`). This is a real state mutation, not an advisory.
- **Auto-dispatch queues when slots are exhausted.** Seed 1, crew 3, 5 queued till orders → 3 active / 2 queued (`probes/out-overload.json`, `queuesRatherThanOverBinds: true`). The scheduler promotes only as many orders as there are free machine/operator slots (`runScheduler:334-339` sets `queueWorkOrder(order, 'phase_capacity')` when `availableSlots === 0`).
- **Truck overload queues correctly.** 2 haul orders with `trucks 1` → 1 active / 1 queued (`out-overload.json`), via `boundTruckSlots >= truckSlots` (`scheduler/index.ts:530-537`).
- **`get_action_capacity` exposes queue depth** (`queued`, `active`, `pausedWeather`, `boundMachines`) so the agent can see overload (`registry/scheduler.ts:225-229`).

## What is broken or missing for an AI agent

- **"Queues rather than over-binds" is relative to raw crew, not reported `schedulableCrew`.** At crew 3 the tool advertises `schedulableCrew 2`, but auto-dispatch happily activates 3 orders (`out-overload.json`: `activeOut 3`, `boundOperators 3`). From the agent's point of view the scheduler *does* over-bind the reported reserve-held limit; only the booking gate honors it. Overload therefore behaves differently depending on whether the order entered via `activate_work_order` (one slot held back) or via the nightly/morning auto-dispatch promotion (no slot held back).
- **The queue reason is not surfaced when the order is promoted.** The tool reports aggregate `queued` counts but the per-order `pausedReason: phase_capacity` lives in state; `buildObservation` only lists work-order ids/statuses (`observe.ts:1866-1876` capacity view has no reason breakdown), so an agent cannot tell *why* a specific order waited without a second tool call.
- **Overload cannot be produced for trucks by over-ordering trucks.** Because the truck cap is the fixed default `1` (Stage 6), an agent that buys a second haul-capable machine still sees exactly one haul order dispatched at a time; the "over-order until the reserve binds" strategy has no effect on the truck dimension.

## Fix

1. Unify the two dispatch paths so both use `schedulableCrewSlots(resolveOverheadReserveHours(...))` as the crew budget (Stage 5 fix); then overload at crew 3/reserve>0 genuinely holds one slot back on both paths.
2. Add `queuedReasons` (count by `pausedReason`) to `get_action_capacity` and to the observation capacity view so the agent can see `phase_capacity` blocking without a hidden-state lookup.
3. Make the truck cap fleet-derived (Stage 6 fix) so over-ordering haul work eventually binds a realistic, visible truck limit.

## Evidence citations

`src/farmbench/engine/scheduler/index.ts:334-339,530-537,687-696`, `src/farmbench/tools/registry-work-order-activation.ts:711-723`, `src/farmbench/tools/registry/scheduler.ts:224-229`, `src/farmbench/engine/observe.ts:1866-1876`; `--seed 1` probes `out-overload.json`, `out-booking-gate.json`, `out-crew-slots.json`.
