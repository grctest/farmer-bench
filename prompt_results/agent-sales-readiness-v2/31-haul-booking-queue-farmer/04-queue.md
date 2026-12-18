# Stage 4 — Queue

**Question:** does `elevatorQueueThroughput` produce a real wait that delays settlement?

**Docs:** `lat.md/marketing-channels.md#Elevator and freight`, `lat.md/machinery-labor.md#Scheduler capacity and state invariants`.

## What works

- **source-verified** `src/farmbench/engine/elevator.ts#elevatorQueueThroughput` allocates one receiving day deterministically: unloading capacity = `ELEVATOR_UNLOADING_RATE_BU_PER_HOUR (500) × ELEVATOR_OPERATING_HOURS_PER_DAY (10)` = 5,000 bu; it returns `processedQueueBu`, `acceptedOfferedBu`, `remainingQueueBu`, `deferredOfferedBu` and `queueWaitHours`.
- **source-verified** It has live callers: `elevatorQueueCost` (used by `haul_load`, `settle_elevator`, `sell_spot`) and `elevatorBuyerAlternatives` (ranking). `elevatorQueueWaitHours` is used by `elevatorQueueThroughput` and `sell_spot`.
- **source-verified** The deferred verdict is a real settlement block: `settle_elevator` returns `DELIVERY_DEFERRED` when `deferredOfferedBu > 0` before posting a sale.
- **probe-verified (P2)** A 2,400-bu processor booking with an 800-bu haul produced `queuedBu 6600`, `queueWaitHours 3.2`, `acceptedBu 0`, `deferredBu 800` on the haul (the haul still succeeded), and `settle_elevator` then refused with `DELIVERY_DEFERRED {queuedBu: 5800, queueWaitHours: 1.6, deferredBu: 800}` until the leftover booking expired.

## What is broken or missing

- **probe-verified (P2, P3) / source-verified** The wait never costs anything on a settling sale. `queueWaitHours = remainingQueueBu / rate`, and a load is accepted only when `acceptedOfferedBu > 0`, which requires `processedQueueBu < 5,000` and therefore `remainingQueueBu = 0`. Whenever the wait is positive, `acceptedOfferedBu` is zero and `settle_elevator` returns `DELIVERY_DEFERRED` before charging `queueCostCents`. In probe P3 the post-miss settlement reported `queueWaitHours 0, queueCostCents 0`. The `queue_idle` ticket line is structurally always zero.
- **source-verified** `haul_load` computes `queue = elevatorQueueCost(...)`, exposes `queueIdleCents` in its result, and posts nothing. The 14,400c reported in P2 is an advisory number with no ledger effect.
- **source-verified** `sell_spot`'s queue uses `bookedDeliveryBu − quantity` and **omits NPC occupancy entirely**, so its queue is a different number from the haul/settle queue for the same lot.
- **source-verified** There is no persisted queue: deferred bushels are not carried to the next day, no truck waits, and `queueWaitHours` never advances a clock or extends a work order. The only reachable deferral is self-inflicted overbooking (farm bookings greater than the load), not the NPC queue: with zero farm bookings the queue is at most 5,000 and always fully processed.
- **source-verified** The haul work order's duration comes from field acres and implement physics, not from queue hours (`src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` via `planOperationCapacity`). The queue cannot delay work it does not feed.

## Fix

1. Decide what the queue means. Either (a) charge idle cost when the load is accepted at haul time and persist the charge, or (b) persist a per-destination backlog that really delays the haul/settlement to a later day. The current middle ground reports a wait that can never be paid.
2. If the intended gate is deferral, reject the haul when `acceptedOfferedBu === 0` instead of succeeding and leaving an unsettled elevator lot.
3. Use `unifiedReceivingQueue` (farm + NPC) in `sell_spot` too, so one queue authority serves every outlet.
4. Remove the `queue_idle` ticket line or wire it; a line that can never be non-zero trains agents to ignore it.
