# Stage 5 — Queue interaction

Question: does `elevatorQueueThroughput` feed into the ranking of a busy versus idle buyer?

## What works

- **source-verified** Each buyer's `queuedBu` (farm bookings + NPC occupancy share) is passed into `elevatorQueueThroughput` inside `elevatorBuyerAlternatives` (`src/farmbench/engine/elevator.ts:665-690`), producing `queueWaitHours` and `queueIdleCostCents`.
- **source-verified** `queueIdleCostCents` is subtracted from `netRevenueCents`, and the sort tie-breaks on `queueWaitHours` (`elevator.ts:668-700`).
- **source-verified** The same throughput math prices the idle cost actually posted at settlement (`unifiedReceivingQueue` in `logistics.ts`, ticket `queueCostCents`).

## What is broken

- **source-verified** The throughput is evaluated per load, not across the day: `queuedBu` is the booked total but each load is processed independently, so two loads from the same farm can each be quoted as if the other's bushels were not unloaded first (the queue is recomputed, not consumed, in the ranking).

Fix: net the day's already-accepted bushels out of `queuedBu` when ranking successive loads.
