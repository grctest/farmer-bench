# Stage 5 — Queue

**Question:** is `get_processor_queue` observable, and does queue depth change when a load is sent?

**Short answer:** the tool is observable and state-backed for capacity, but it is not a queue read. It re-plans every current herd as if it were being delivered today, ignores the scheduled processing receivables that actually form the delivery queue, and publishes a `capacityUsed` number that contradicts its own `remainingToday`.

## The tool

`get_processor_queue` is registered read-only at order 74.1, phase `*` (`markets.ts:2083-2095`), and delegates to `manageProcessorQueue` (`registry-livestock-depth.ts:98-138`). The same function backs `manage_livestock action=processor_queue` (`registry-livestock.ts:300`), but that action is not named in the `manage_livestock` description (`livestock.ts:96-97`) and is not in `MANAGE_LIVESTOCK_ACTIONS` (`registry-livestock.ts:3596-3629`) — an enum that has no consumer anywhere in `src`.

The handler builds `entries` from **every live herd**, with `readyDay = today` and `head = herd.head`, then asks `processorDeliverySlots` for a 7-day plan. It returns `accepted`/`queued`/`capacityUsed`/`overflow` plus `dailyCapacityHead`, `usedToday` and `remainingToday`.

## Runtime probe (`--seed 1`, nothing booked)

```
queue code: OK
{"accepted":[{"id":"H-001","speciesId":"layer","head":60,"slotDay":1,"queuePosition":0}],
 "queued":[],"capacityUsed":60,"dailyCapacity":60,"deferredHead":0,"overflow":false,
 "dailyCapacityHead":60,"usedToday":0,"remainingToday":60,"capacityBasis":"herd-scale"}
```

`capacityUsed: 60` is not usage: `usedToday` is `0` and `remainingToday` is `60`. The planner simply assumed the whole herd would be delivered today. Nothing has been booked.

## Why it is not queue depth

1. **No persisted queue is read.** The real outstanding deliveries are `scheduled` items with `kind: 'processing'` (`markets.ts:1890-1901`; `registry-livestock-depth.ts:830-841`; `livestock-processing.ts:489-521`). The handler never looks at them. Bookings already made for future days do not appear.
2. **It re-plans herds, not deliveries.** A herd that cannot legally be sent (withdrawal, quarantine, immature, clinical sickness) still occupies the plan; a herd with three booked loads appears once.
3. **`queuePosition` is an array index**, not a position in any persisted queue (`livestock-processing.ts:852,863`).
4. **Horizon is unreachable from the public read.** The handler reads `horizonDays` (`registry-livestock-depth.ts:124`), but a runtime probe of `get_processor_queue` shows `horizonDays` is in neither the provider schema nor the closed dispatch schema; the declared `days` key is never read and is not echoed either.
5. **No cancellation surface.** Once booked, a processing delivery cannot be cancelled or rescheduled by the agent; only the seeded pickup-miss path reschedules it (`livestock.ts:689-745`).

## Where the real queue *is* visible

Every scheduled item is projected to the deadline wall by `observe-views.ts:5120-5128` through `scheduledDeadline` (`observe-alerts.ts:546-572`). A processing receivable therefore appears as a generic deadline with `kind: 'processing'` and a positive `amountCents` only when it is within `NEAR_TERM_DEADLINE_DAYS = 3` (`observe-views.ts:33,5128`). It is indistinguishable from a payable, carries no `enablingTool`, and the default 14-day pickup means it is invisible for the first 11 days. `dueYesterday` (`observe-alerts.ts:498-511`) shows it the day after.

`get_herd_status` publishes `processorPickupRisk` from the next scheduled pickup (`foundation.ts:331-371`) — that is the one read that genuinely reflects the persisted queue.

## Verdict

**Observable but not state-backed as a queue.** The capacity side is state-backed; the queue side is a hypothetical same-day plan. An agent cannot use it to see what is already booked, what is in front of it, or when its truck will actually go.
