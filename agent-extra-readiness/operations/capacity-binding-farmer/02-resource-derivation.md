# Stage 2 — Resource derivation

## Question

Does `capacityResourcesForState` reflect the live state's real slots, and does the agent-facing readout agree?

## Intended contract (docs)

`lat.md/scheduler.md#Capacity` (lines 25–29) states that `CapacityResources` holds the counts and `capacityResourcesForState` derives per-phase availability; `lat.md/scheduler.md#Crew capacity caveat` (lines 63–68) says hiring or buying kit raises binding capacity. `lat.md/machinery-labor.md#Labor` (lines 19–23) says crew is owner plus employed hands.

## What works

- `capacityResourcesForState` (`src/farmbench/engine/scheduler/capacity.ts:55-78`) derives `crew = 1 + employed` and `machines = max(base.machines, serviceableMachines)`, filtering the fleet by `condition > 0`, `!outOfService`, `!machineGrounded`, and `machineDelivered`. On the `--seed 1` opening state it returned `{crew:1, machines:10, trucks:1, ownerCapacityMultiplier:1}` (`probes/out-opening.json`) — exactly the 10 delivered, serviceable machines in state.
- The agent-facing readout agrees: `get_action_capacity` reported `crew:1, machines:10, schedulableMachines:10, schedulableCrew:1, boundMachines:0` on the same state (`probes/out-opening.json`). A hired hand raised `crew` to 2 while `schedulableCrew` stayed 1 (the overhead reserve holds one slot back) — `probes/out-round-limit.ts` context and `capacity.ts#schedulableCrewSlots:213-226`.
- Live callers are real, not advisory: `capacityResourcesForState` is called by the scheduler (`engine/scheduler/index.ts:264`), the dispatcher (`runner/dispatcher.ts:380,1310`), the observation builder (`engine/observe.ts:1868`), the capacity tool (`tools/registry/scheduler.ts:156`), and both activation helpers (`tools/registry-work-order-activation.ts:80`, `tools/registry-work-order-zones.ts:274`, `tools/registry-work-orders.ts:1516`).

## What is broken or missing for an AI agent

- **Derived machine slots are not the slots an order can actually use.** `capacityResourcesForState` counts all serviceable machines (10), but `bindRunnableCropWorkOrder` binds only a machine that passes `activateOperationWorkOrder`, and the scheduler auto-dispatch may ignore capability (finding F3). The `--seed 1` no-args probe bound a `plant` order to `chisel_plow_12ft` (catalog capability `['till']`) even though 10 "slots" were reported. So the reported `machineSlots:10` overstates usable planting capacity; the agent has no tool-side signal that only a planter-class implement is valid.
- The fleet-count floor is deliberate (`capacity.ts:72` `Math.max(base.machines, serviceableMachines)`, documented at `capacity.ts:52-53`), so a farm with zero delivered machines still reports `machines:1`. This is documented intent, not a defect, but it means the readout is a *floor*, not a strict reflection of zero capacity.

## Fix

1. When an agent reads `machineSlots`, also expose per-operation usable slots (e.g. `machineSlotsByOperation` derived from catalog equipment capabilities), so a `plant` order is not planned against 10 till/transport implements.
2. Fix the capability filtering in binding (F3) so the reported slot count corresponds to bindable slots.

## Evidence citations

`src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState:55-78`, `#schedulableCrewSlots:213-226`; `src/farmbench/engine/scheduler/index.ts:264`; `src/farmbench/runner/dispatcher.ts:380,1310`; `src/farmbench/engine/observe.ts:1868`; `src/farmbench/tools/registry/scheduler.ts:156`; `--seed 1` probes `out-opening.json`, `out-noargs.json`.
