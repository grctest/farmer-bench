# Stage 7 — Throughput check

## Question

Do more orders actually dispatch and settle after a purchase, not merely show a larger number?

## Intended contract (docs)

`lat.md/scheduler.md#Capacity:25-29` says capacity bounds how much work a phase can absorb; `#Scheduling loop:31-35` says the scheduler assigns operators, honours daylight and posts fuel/wear, with `runScheduler` choosing orders and preemption. `lat.md/scheduler.md#Work orders:7-11` enumerates `createWorkOrder`, `advanceWorkOrder`, `completeWorkOrder`. `lat.md/tool-domains#Work-order tools:25-29` says `maybeActivateCropWorkOrder` keeps a proposal when resources cannot bind and names `activate_work_order` as the enabling tool. `lat.md/scheduler.md#Crew capacity caveat:67` says crop-work tools bind a runnable machine/operator or queue work rather than charging a `proposed` order that never runs.

## What works

- The `--seed 1` throughput probe drove three `start_work_order` → `activate_work_order` calls and three `end_phase` calls per arm through `invokeTool`:
  - **Baseline** (crew 1, machines 10): activation codes `OK:active`, `OPERATOR_BUSY`, `OPERATOR_BUSY`; `active: 1`; 1 order had `lastProgressTick !== null` and reached `complete` after three phases.
  - **Hired 2 workers** (crew 3, machines 10): `crew: 3`, `schedulableCrew: 2`; activation codes `OK:active`, `OK:active`, `OK:queued`; all three orders ended `active`; 3 orders made progress after three phases.
  - **Bought 1 machine** (crew 1, machines 11): machine slot 10→11, but activation codes stayed `OK:active`, `OPERATOR_BUSY`, `OPERATOR_BUSY`; still only 1 active / 1 progressed.
- So a purchase that relaxes the actual binding constraint (crew) does raise dispatch and progress: 1 → 3 active/progressing orders. The "queue instead of silently charge a proposal" contract at `lat.md/tool-domains#Work-order tools` is observed: the second order stayed `proposed` at crew 1 and became `active`/`queued` once crew grew.
- `src/farmbench/engine/scheduler/index.ts#runScheduler:334-339` queues an active order with reason `phase_capacity` when `availableSlots === 0`; `:503-544` promotes queued orders into free slots, gated by `effectiveResources.trucks` for haul operations.

## What is broken or missing for an AI agent

- **Machine purchases are throughput-neutral while crew-bound.** In the bought-machine arm the displayed machine slot grew but no additional order dispatched or settled. This is physically consistent with `availableSlots = min(machines, crew)` (`index.ts:326-332`) but the tool surface does not say which resource binds, so the agent cannot distinguish "purchase worked but crew binds" from "purchase did nothing."
- **The first hire is also throughput-neutral at the activation boundary.** At crew 2, `schedulableCrew` remains 1 and the second order returns `OK:queued` (stage 5), so the agent must hire twice to observe a second concurrent order.
- **Truck purchases cannot raise haul throughput** because `trucks` stays 1 (stage 6); `boundTruckSlots >= truckSlots` at `index.ts:533-538` will keep haul orders queued no matter how many trucks are in the fleet.
- Settlement of the extra work is real but slow in the probe window: the hired-2 arm had 3 progressing orders and 0 completed after three phases, so a short-window agent may see progress but no cash yet.

## Fix

1. Add a `bindingConstraint` field to `get_action_capacity` data and to `Observation.capacity`, computed from the same slot arithmetic as `index.ts:326-332`, so an agent buys the resource that can actually raise throughput.
2. Align activation and dispatch on one crew-slot rule (stage 5 fix), then add a fixed-seed regression asserting that a second hire raises both `schedulableCrew` and the number of simultaneously active orders.
3. After fixing truck derivation, add a haul-order probe asserting a second truck raises `trucks` and allows a second concurrent haul order.

## Evidence citations

`src/farmbench/engine/scheduler/index.ts#runScheduler:326-339,503-544`; `src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots:213-226`; `src/farmbench/tools/registry-work-order-activation.ts:63-80,704`; `src/farmbench/tools/registry/scheduler.ts:243-278`; `--seed 1` probe fields `throughput.baseline`, `throughput.hired2`, `throughput.boughtMachine`, `hire0/hire1/hire2`.
