# Findings and fixes — haul booking queue

Verdict **READY-WITH-GAPS**: capacity, ranking, queue cost and miss penalties are live, but the queue
is not a persisted backlog and hauling does not require a booking.

## F1 [Medium] `haul_load` does not require a prior booking

- **Where:** `src/farmbench/tools/registry/logistics.ts:1040-1060` (`coveringBooking` optional).
- **Why:** the delivery booking reserves capacity and a phase slot, but a haul can move grain and settle without one, so the "booking queue" is bypassable.
- **Fix:** require a same-destination booking for the queued workflow, or document that booking is optional.
- **Evidence:** source-verified.

## F2 [Medium] The queue is a computed wait, not a persisted backlog

- **Where:** `src/farmbench/engine/elevator.ts#elevatorQueueThroughput`;
  `src/farmbench/tools/registry/logistics.ts` settlement paths.
- **Why:** deferred bushels are not carried to the next day; the wait is converted to an idle cost in the same call, so there is no real queue and the cost can be charged for the agent's own load.
- **Fix:** persist per-destination backlog and price only queue-ahead.
- **Evidence:** source-verified.

## F3 [Low] A stale booking can override a better ranking

- **Where:** `src/farmbench/tools/registry/logistics.ts` haul destination selection
  (`bookedBuyerId ?? ranked[0]`).
- **Why:** the chosen buyer is not labelled by source and a dominated booking is not re-ranked.
- **Fix:** echo `chosenBy` and warn when the booking is dominated.
- **Evidence:** source-verified.

## F4 [Low] Miss sweep can charge a late-but-completed haul

- **Where:** `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses`.
- **Why:** detection is by due window only, without reconciling completed hauls/bookings first.
- **Fix:** reconcile fulfilled deliveries before applying misses.
- **Evidence:** source-verified.

## F5 [Low] Standing change is not itemized for the agent

- **Where:** `src/farmbench/engine/buyer-standing.ts#getBuyerStanding`;
  `src/farmbench/tools/registry/market-channels.ts#get_market_standing`.
- **Why:** the score and penalty show, but not the booking/days-late history that produced them.
- **Fix:** publish the miss history.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `ELEVATOR_DAILY_BU_CAP` is a fallback; per-buyer bands from
  `receiving.json` are enforced on both `schedule_delivery` and `haul_load` with NPC occupancy included.
- **source-verified** `rankHaulDestinations` has live callers and determines the buyer unless overridden.
- **source-verified** `elevatorQueueThroughput` prices a queue wait that is charged at settlement.
- **source-verified** `applyDeliveryWindowMisses` runs nightly, posts a loss and moves standing, and
  `deliveryWindowStandingDelta` feeds the buyer price/penalty.
