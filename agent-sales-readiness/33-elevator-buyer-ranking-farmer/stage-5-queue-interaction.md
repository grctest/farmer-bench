# Stage 5 — Queue interaction

Does `elevatorQueueThroughput` feed into the ranking of a busy versus an idle buyer? The helper is live and correctly computes unloading capacity, accepted/deferred bushels and wait, but in `elevatorBuyerAlternatives` its wait is only the **second** sort key behind net revenue. With the catalog giving two eligible buyers different freight and identical price/basis/premium, net revenues never tie, so occupancy cannot change the winner; where the queue does bind, it rejects deferred deliveries and posts idle cost from the player's own bookings.

## What works

- `elevatorQueueThroughput` (`src/farmbench/engine/elevator.ts:395-432`) derives `unloadingCapacityBu = rate × hours` (500 × 10 = 5000 bu), processes the existing queue first, accepts the remainder of the offered load, and reports `deferredOfferedBu` and `queueWaitHours` via `elevatorQueueWaitHours` (`:379-392`). [[lat.md/marketing-channels#Elevator and freight]]
- It is genuinely called inside the ranking: `elevatorBuyerAlternatives` passes each buyer's `queuedBu`, rate and hours (`elevator.ts:482-487`) and publishes `acceptedTodayBu`, `deferredBu` and `queueWaitHours` on every offer (`:498-502`). `elevatorQueueCost` also calls it (`elevator.ts:126-151`).
- Queue effects are not merely advisory: `settle_elevator` returns `DELIVERY_DEFERRED` when the queue defers any bushels (`logistics.ts:658-671`), and posts a real `marketing`/`cash` entry for `queueIdleCostCents` (`:899-919`). `sell_spot` applies the same deferral gate (`markets.ts:481-513`). [[lat.md/events-markets#Markets and prices]]
- Arena slot occupancy is published by `get_elevator_slots` (`src/farmbench/tools/registry/foundation.ts:454-473`), giving an agent a queue readout even though it is not yet wired to ranking (F-04).

## What is broken or missing for an AI agent

- **Wait is a tie-break only.** `offers.sort((left, right) => right.netRevenueCents - left.netRevenueCents || left.queueWaitHours - right.queueWaitHours || compareCodeUnits(...))` (`elevator.ts:505-510`). Because `spot_elevator` (18 km) and `coop_contract` (28 km) differ by `10 km × 185 c/km × loads` in transport cost (`logistics.ts:68-80,161-166`) with identical gross/basis/premium, their net revenues cannot tie; a busy elevator therefore stays top-ranked with a longer wait.
- **The queue is the player's booking ledger, not physical occupancy.** `queuedBu` is `bookedDeliveryBu(state, channel.id, state.clock.day, state.clock.yearIndex)` (`logistics.ts:154-159,169-185`), i.e. same-day `delivery` scheduled items the player created. A rival filling `state.competitors.elevatorSlots` is invisible here (F-04).
- **Queue idle cash is computed on a narrow leftover.** `settle_elevator` uses `bookedDeliveryBu(queueDest) - quantity` with `queueDest = lot.storageStructureId ?? 'elevator'` (`logistics.ts:643-657`), while ranking used the destination id; after the haul relabels the lot to `'elevator'` (`crop-haul.ts:70`), the two queues can refer to different keys.
- `ELEVATOR_DAILY_BU_CAP` (5000 bu/day/destination, `logistics.ts:62,227-239,508-534`) bounds bookings but is a provisional constant, so a "busy" day is hard to create in a single-farm season and the deferral branch is rarely exercised on seed 1.

## How to fix

1. Promote `queueWaitHours` (or a wait/idle-cost term) into the `netRevenueCents` calculation itself — subtract `queueIdleCostCents(wait)` in `elevatorBuyerAlternatives` (`elevator.ts:474-481`) — so occupancy changes the primary rank, not just a tie-break.
2. Unify the queue source: merge `bookedDeliveryBu` with the competitor `elevatorSlots` booked units for the same `buyerId`, and use the chosen `dest` (not `lot.storageStructureId`) when computing `queuedBu` at settlement (`logistics.ts:599-603,643-657`).
3. Add a seeded dispatcher test with a near-tie buyer pair (equal price and freight) asserting a busy buyer drops below an idle one, plus a cash assertion for the queue-idle ledger entry.

## Evidence

Source-verified: `elevator.ts:126-151,379-432,482-487,498-510`; `logistics.ts:62,68-80,154-159,161-166,169-185,227-239,508-534,643-657,658-671,899-919`; `markets.ts:481-513`; `crop-haul.ts:70`; `foundation.ts:454-473`. Probe unavailable, see folder README.
