# Stage 3 — Destination ranking

Question: does `rankHaulDestinations` have a live caller and actually change the chosen buyer?

## What works

- **source-verified** `rankHaulDestinations` (`logistics.ts:434-...`) builds one offer per eligible
  channel from engine terms, moisture, drying, distance, queue wait and competitor occupancy, then
  sorts by net revenue.
- **source-verified** Live callers: `get_elevator_matrix` (`:834`), `haul_load` (`:1036`),
  `settle_elevator` preview (`:1573`), `sell_spot` (`markets-tool-sell-spot.ts:311`) and grain storage
  overflow (`storage.ts:1963`).
- **source-verified** In `haul_load` the chosen destination is `rankingBypassed ? requestedDest :
  bookedBuyerId ?? ranked[0].buyerId ?? 'elevator'` (`logistics.ts:1050-1060`), so the ranking
  determines the buyer unless the agent explicitly overrides it.
- **source-verified** The override is disclosed: `rankingBypassed` is returned by both the matrix and
  the haul (`logistics.ts:870`, and the haul result).

## What is broken

- **source-verified** A same-day booking can override the ranking (`bookedBuyerId`), which is correct for the reserved load but means a stale booking can send grain to a worse buyer than the current ranking; the result does not flag that the booking, not the ranking, chose.
- **source-verified** Competitor occupancy (`competitorQueueBuForDay`) changes the queue term but not the quoted basis; see prompt 33 for the basis concern.

Fix: echo `chosenBy: 'requested' | 'booking' | 'ranking'` and re-rank or warn when a booking is now dominated.
