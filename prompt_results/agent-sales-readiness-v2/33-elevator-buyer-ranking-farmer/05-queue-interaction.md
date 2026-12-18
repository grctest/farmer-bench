# Stage 5 - Queue interaction

**Question:** does `elevatorQueueThroughput` feed into the ranking of a busy versus idle
buyer?
**Verdict: BROKEN (structurally wired, numerically inert).** The throughput result feeds
the offer, but `queueWaitHours` is computed on the queue left after a full receiving day,
so a normal backlog prices as zero wait and zero idle cost.

## What works

- `src/farmbench/engine/elevator.ts#elevatorQueueThroughput` allocates a receiving day:
  `unloadingCapacityBu = rate x hours`, `processedQueueBu = min(queued, capacity)`,
  `acceptedOfferedBu = min(offered, capacity - processed)`, `deferredOfferedBu` and a
  `queueWaitHours`.
- `elevatorQueueCost` turns that into `idleCostCents`, and
  `elevatorBuyerAlternatives` subtracts `queueIdleCents` from `netRevenueCents`, so a
  busier buyer can rank lower.
- `unifiedElevatorQueueBu`/`unifiedQueueIdleCostCents` join the farm's bookings with the
  NPC backlog for the settlement read.

## What is broken or missing for an AI agent

1. **Wait is measured after the day's capacity, not for the arriving truck.**
   `elevatorQueueThroughput` returns
   `queueWaitHours: elevatorQueueWaitHours(remainingQueueBu, rate)`, where
   `remainingQueueBu = queuedBu - processedQueueBu`. With `queuedBu = 4000`,
   `rate = 500/h`, `hours = 10`: capacity 5,000, processed 4,000, remaining 0 ->
   `queueWaitHours = 0`, `idleCostCents = 0`. The module's own published
   `elevatorQueueWaitHours(4000, 500)` would return 8 hours for the same backlog.
   The arriving truck is not served instantly; the formula is only correct for
   spillover beyond one day.
2. **Consequence: NPC occupancy cannot move wait or price.** The ranking's occupancy
   share is at most 5,000 bu (exactly capacity), so `queueWaitHours` stays 0 for any
   pure NPC backlog. Competitor occupancy changes `acceptedTodayBu`/`deferredBu` but
   not `netRevenueCents` through the queue.
3. **Deferral is not priced in the offer.** `acceptedTodayBu` can be less than the
   offered quantity while `netRevenueCents` still counts the full quantity's gross.
   Seed-1 probe, 1,000 bu corn: `coop_contract` ranked first with
   `acceptedTodayBu: 946, deferredBu: 54, netRevenueCents: 449446`
   (the 54 bu contribute no deduction).
4. **`haul_load` reports queue idle but never posts it.** `queueIdleCents` is returned in
   `haul_load` data, but only `settle_elevator` (and `sell_spot`) post the queue-idle
   ledger entry. A reported cost that is not settled is a notice-only seam.
5. **Two queue models disagree.** Ranking uses `occupancyShare =
   competitorBu / (1 + distance/18)` (e.g. 4,054 for the 4.2 km co-op), settlement uses
   `npcBooked - consumed` (4,000 for a 1,000-bu settlement). Same day, same buyer,
   different queued bushels.

## How to fix

- Compute the wait for the arriving truck, e.g.
  `(queuedBu + offeredBu) / unloadingRateBuPerHour`, and use it for idle cost; keep the
  day-allocation fields separate.
- Price `deferredOfferedBu` in the offer (e.g. scale gross to accepted share) so a
  buyer that cannot take the load cannot rank first on it.
- Post `haul_load`'s queue idle or stop reporting it as a cost.
- Share one queue authority between `rankHaulDestinations` and `settle_elevator`.

## Evidence

- File/symbol: `elevator.ts#elevatorQueueThroughput` (lines 591-608),
  `#elevatorQueueWaitHours` (556), `#elevatorQueueCost` (170),
  `#elevatorBuyerAlternatives` (651-657); `logistics.ts#unifiedReceivingQueue`
  (548-573), `haul_load` queue read (1102-1106), `settle_elevator` queue read
  (1612-1619).
- Seed-1 probe: matrix for 1,000 bu corn at 18%: `queueWaitHours: 0`,
  `queueIdleCostCents: 0`, `npcBookedBu: 5000`, `queuedBu: 4000`;
  `coop_contract` `acceptedTodayBu: 946`, `deferredBu: 54`.
