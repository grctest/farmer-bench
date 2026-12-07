# Stage 3-4 - Destination ranking and queue

Does `rankHaulDestinations` have a live caller and change the buyer, and does `elevatorQueueThroughput` produce a real wait that delays settlement?

## Evidence matrix

| Item | Source symbol | Evidence class | Result |
|---|---|---|---|
| Ranking helper | `rankHaulDestinations` [[src/farmbench/tools/registry/logistics.ts]] 442-536 | source-verified | Net-revenue ranking |
| Live callers | `sell_spot` markets-tool-sell-spot.ts:307; `haul_load` logistics.ts:1028; `settle_elevator` 1526; `manage_storage` storage.ts:1473 | source-verified | Real |
| Chosen buyer | `sell_spot` `deliveryDest = rankedDestinations[0]?.buyerId` markets-tool-sell-spot.ts:317-320; `haul_load` `dest = rankingBypassed ? requested : ranked[0]` 1035-1037 | source-verified | Changes destination |
| Throughput helper | `elevatorQueueThroughput` [[src/farmbench/engine/elevator.ts#elevatorQueueThroughput]] 577-614 | source-verified | Allocates a receiving day |
| Where the wait goes | `elevatorBuyerAlternatives` elevator.ts:656-662; `haul_load` logistics.ts:1067-1071; `settle_elevator` 1568-1576 | source-verified | Feeds `queueIdleCostCents` only |
| Deferral | `deferredOfferedBu > 0` -> `DELIVERY_DEFERRED` (sell_spot 703-717; settle 1577-1590) | source-verified | Real block |

## Trace

Ranking is not advisory: both sale and haul use `ranked[0].buyerId` unless the caller explicitly bypasses it (`haul_load` with a named dest, 1026-1037). Queue backlog is computed from farm bookings plus NPC occupancy (557-583).

The throughput result exposes `queueWaitHours`, but every consumer converts it to `queueIdleCostCents`; nothing reschedules the work order or delays the settlement day by that wait. The wait is therefore an **economic** cost, not a temporal delay. Overflow above the day's unloading capacity is refused (`DELIVERY_DEFERRED`), which is the real temporal constraint.

## What is broken/missing

"Delays settlement" is not implemented as a delay (H31-1, Medium): only the idle cost and the deferral block exist.
