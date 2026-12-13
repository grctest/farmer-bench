# Stage 5 - Activation gate

Does `maybeActivateCropWorkOrder` activate only when a slot is bound?

## What works

- `maybeActivateCropWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:2615-2635`) delegates to `activateCropWorkOrderCore` (`:2485-2613`). The planting path passes `requireRunnable: true` (`registry-work-order-planting.ts:1597-1600`), so with no machine/operator it goes to `bindRunnableCropWorkOrder` (`src/farmbench/tools/registry-work-order-zones.ts:269-330`), which searches free serviceable machines and free qualified operators, tries `activateOperationWorkOrder`, and otherwise queues the order with `phase_capacity` and an `activate_work_order` enabling tool (`registry-work-order-zones.ts:470-505`).
- `activateOperationWorkOrder` binds through `reserveWorkOrder` then `activateWorkOrder` (`src/farmbench/tools/registry-work-order-activation.ts:1076-1093`), after machine capability, fuel preflight, machine/operator busy checks, and crew-slot capacity checks (`:950-1075`). If crew/machine slots are saturated it queues instead of activating (`:1063-1067`).
- Activation is refused for terminal orders via `assertTransition` (`src/farmbench/engine/scheduler/work-orders.ts:548-567,731-757`).
- A failed activation drops the proposal (or queues it) rather than leaving a half-bound order: capability/power failures are returned with `configure_machine`; capacity failures queue (`registry-work-orders.ts:2558-2612`).

## What is broken or missing

- **`FB-04-02` (Low): truck-fleet slots are not part of the activation gate.** `activateOperationWorkOrder` checks machine and operator slots but never `boundTruckSlots` against `resources.trucks`; the only truck guard is same-truck double booking inside `machineCapabilityVerdict` (`src/farmbench/engine/scheduler/machine-capability.ts:134-155`; `truckDoubleBookingRefusal` `src/farmbench/engine/scheduler/capacity.ts:276-304`). The scheduler enforces the fleet count at dispatch/resume (`src/farmbench/engine/scheduler/index.ts:804-826,1636-1715`), so a tool can report a haul/transport order `active` that the next tick demotes to `queued`.
- `activate_work_order` for a `paused_zone_blocked` order fails with `LIMIT_REACHED` instead of resuming (cross-referenced from the work-order-lifecycle audit).

## How to fix

- Add the truck-slot check to `activateOperationWorkOrder` (count `boundTruckSlots(otherOrders, state)` against `capacityResourcesForState(...).trucks`) and queue with `truck_slots` when saturated; or document that the scheduler is the only truck-slot authority.
- Treat every `isPaused` status as a resume in the activation tool.

## Evidence

- `src/farmbench/tools/registry-work-orders.ts:2485-2635`; `src/farmbench/tools/registry-work-order-activation.ts:950-1093`; `src/farmbench/tools/registry-work-order-zones.ts:269-330,470-505`; `src/farmbench/engine/scheduler/machine-capability.ts:134-155`; `src/farmbench/engine/scheduler/capacity.ts:276-304`; `src/farmbench/engine/scheduler/index.ts:804-826,1636-1715`; `src/farmbench/engine/scheduler/work-orders.ts:548-567,731-757`.
- `lat.md/scheduler.md#Capacity`; `lat.md/tool-domains.md#Work-order tools`.
- Runtime: not re-probed.
