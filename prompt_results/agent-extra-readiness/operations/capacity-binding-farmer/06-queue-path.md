# Stage 6 — Queue path

## Question

Does a QUEUED order hold its place without spending seed?

## Intended contract (docs)

`lat.md/scheduler.md#Work orders:11` and `#Scheduling loop:35` describe deterministic priority and preemption; `lat.md/scheduler.md#Capacity:29` says truck slots are bounded against the fleet; `lat.md/scheduler.md#Crew capacity caveat:67` promises queueing "rather than charging a `proposed` order that never runs." `lat.md/tool-domains.md#Work-order tools:29` promises the agent can see that work still needs scheduling "instead of silently paying for an order the scheduler will never run."

## What works

- The queue is a real scheduler structure, not a notice. `queueWorkOrder` (`src/farmbench/engine/scheduler/work-orders.ts:506-520`) records `status:'queued'`, `pausedReason:'phase_capacity'`, clears machine/operator bindings. `runScheduler` (`engine/scheduler/index.ts:503-657`) promotes queued orders via `selectNextQueuedOrder` when field hours and slots are free, honoring truck slots (533–538), qualification (550–577), and preemption (584–628).
- On `--seed 1`, a second planting order returned `QUEUED` with `workOrderStatus:'queued'` while the first bound the only crew slot (`probes/out-binding.json`); `get_action_capacity` and the observation both reported `queued:1` (`probes/out-settlement.json`), so the queue depth is observable.
- The queued order did promote and settle: `probes/out-settlement.json` shows WO-2 `active` on day 1 and finally `complete`, with both fields cropped — the queue holds its place across phases.

## What is broken or missing for an AI agent

- **The queued order spends seed before it holds a slot.** `probes/out-binding.json` shows seed `240000→80000` (−160000) on the `QUEUED` order whose `machineId`/`operatorId` are `null`. `probes/out-seed-postings.json` shows the seed ledger posting for that slotless order. In the provisional path, `probes/out-provisional-cancel.json` shows 48334c cash debited for the queued order and **0** refunded after `cancel_work_order` succeeded — so a cancelled, never-run order permanently loses its seed cost. This is the suspected dead/advisory seam, confirmed.
- **Promotion ignores the agent's requested machine.** The queued order was created with `machine_id:'planter_8row'`, but `queueWorkOrder` clears it, and the scheduler promoted it to the first free machine `chisel_plow_12ft` (`probes/out-settlement.json`, `firstPromotion.machineId`). The agent cannot rely on its slot choice surviving the queue.
- **At round-limit closure the queue status can be stale** (`probes/out-round-limit.json`): the envelope says `queued`, the state says `active` in the same call.

## Fix

1. Make creation seed-neutral for `queued`/`proposed` orders and charge at the promotion/binding event (Stage 4 fix), so a queued order holds its place for free.
2. Preserve the requested `machine_id` on `queueWorkOrder` and have the scheduler prefer it when it becomes free (fall back to a capable machine only if unavailable).
3. Correct `workOrderStatus` after phase-closure ticks (Stage 5 fix).

## Evidence citations

`src/farmbench/engine/scheduler/work-orders.ts#queueWorkOrder:506-520`; `src/farmbench/engine/scheduler/index.ts#runScheduler:503-657`; `src/farmbench/tools/registry-work-order-planting.ts:761-766`; `--seed 1` probes `out-binding.json`, `out-settlement.json`, `out-seed-postings.json`, `out-provisional-cancel.json`, `out-round-limit.json`.
