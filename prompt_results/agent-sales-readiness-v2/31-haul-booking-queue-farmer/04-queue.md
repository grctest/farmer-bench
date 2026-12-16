# Stage 4 — Queue

Question: does `elevatorQueueThroughput` produce a real wait that delays settlement?

## What works

- **source-verified** `elevatorQueueThroughput` (`src/farmbench/engine/elevator.ts:572`) allocates one receiving day between queued and offered bushels, returning `acceptedOfferedBu`, `deferredOfferedBu` and `queueWaitHours`.
- **source-verified** It is live: `elevatorBuyerAlternatives` (`elevator.ts:651`) uses it per buyer for ranking, and `elevatorQueueCost`/`unifiedReceivingQueue` use it at settlement (`logistics.ts` sell/elevator paths).
- **source-verified** The wait is priced: `queueIdleCostCents` is a ticket line and a separate `marketing`/`cash` posting at settlement (`logistics.ts:1955-1970`).
- **source-verified** An offer exceeding the day's unloading capacity returns `DELIVERY_DEFERRED` on `sell_spot` when enforcement is on (`markets-tool-sell-spot.ts:730-745`).

## What is broken

- **source-verified** The wait does not delay settlement: the sale settles in the same call and the wait is converted to a cost. There is no queued-truck state, no next-day backlog, and no time-of-day unloading constraint; `operatingHoursPerDay` comes from buyer terms.
- **source-verified** The idle cost is charged even when the queue is only the agent's own load (competitor occupancy 0 and no farm bookings), because the wait is computed from `remainingQueueBu` after subtracting the day's capacity.

Fix: persist a per-destination backlog so deferred bushels actually wait for the next day, and price only the wait attributable to queue-ahead of the load.
