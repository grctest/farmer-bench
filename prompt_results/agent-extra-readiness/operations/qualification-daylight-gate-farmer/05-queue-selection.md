# Stage 5 — Queue selection

## Question

Does `selectNextQueuedOrder` pick the next eligible order instead of skipping it?

## Intended contract (docs)

`lat.md/scheduler.md#Scheduling loop` (line 35) names `selectNextQueuedOrder` as the order chooser. `lat.md/scheduler.md#Work orders` (line 11) says `sortWorkOrders` fixes deterministic priority. The prompt's suspected seam is that "the next eligible order is skipped" when the qualification/daylight gate is advisory.

## What works

- **Selection order is deterministic and fair.** `src/farmbench/engine/scheduler/work-orders.ts#selectNextQueuedOrder:1235-1250` takes the highest-priority head, then the longest-waiting order within that priority+enterprise class. Probe `out-05`: a set `{A-P1-old, B-P2, C-P1-new}` is selected in order `B-P2 → A-P1-old → C-P1-new` — priority wins, then wait time. No eligible order is skipped by the selection function itself.
- **Eligibility is enforced by the caller loop, not the chooser.** `runScheduler` (`scheduler/index.ts:516-656`) selects an order, then checks field trafficability, truck slots, machine availability and `operatorQualifiedForOperation` for auto-dispatch, with preemption of lower-priority active work; an order that cannot dispatch stays `queued` and the loop proceeds to the next candidate.
- **Live probe confirms the next eligible order dispatches.** Probe `out-05` `blockedHighPriority`: with the owner injured (so no spray-certified operator exists) and a skill-1 no-cert hand, the higher-priority spray order (`WO-Q-SPRAY`, priority 2) stays `queued`, while the lower-priority till order (`WO-Q-TILL`, priority 1) dispatches to `W-1` and becomes `active`. The next eligible order was **not** skipped.
- **Reassignment is visible when a delegated hand is unavailable** via the `WORK_ORDER_REASSIGNED` effect (`scheduler/index.ts:638-649`).

## What is broken or missing for an AI agent

- **Selection ignores eligibility by design.** `selectNextQueuedOrder` filters only `status === 'queued'`; it does not consider qualification, daylight or trafficability. A permanently-unworkable top-priority order is re-selected on every tick. Probe `out-05` shows this does not *block* lower-priority work, but the chooser cannot itself answer "what is the next *eligible* order" — that answer lives in the dispatch loop's side effects.
- **The agent cannot predict the choice from the order view alone.** `get_work_orders` returns raw orders without computed `queueWaitTicks`, eligibility or the chosen-next marker, so a text-only agent cannot see why one queued order advanced and another did not.

## Fix

1. Add a read-only `get_next_queued_order` tool (or a `nextQueuedOrderId` field on the observation) that reports `selectNextQueuedOrder`'s choice plus the reason the current head is not dispatchable, so the agent can audit fairness.
2. Optionally add an `eligibleNow` predicate to `selectNextQueuedOrder` that skips orders with no qualified free operator/no daylight hours, while keeping priority+wait ordering; test that the blocked-head scenario still dispatches the next eligible order.

## Evidence citations

`src/farmbench/engine/scheduler/work-orders.ts#selectNextQueuedOrder:1235-1250,#longestWaitingQueued:1207-1226`; `src/farmbench/engine/scheduler/index.ts#runScheduler:516-656,#preemptQueuedOrder:702-738`; `--seed 1` probe `probes/out-05-queue.json` (`selectionOrder`, `liveDispatch`, `blockedHighPriority`).
