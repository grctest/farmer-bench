# Stage 5 - Queue interaction

**Question:** does `elevatorQueueThroughput` feed into the ranking of a busy versus idle buyer?

**Answer:** it feeds the arithmetic, but a busy buyer only gets a non-zero wait in the case where a booking or settlement would be deferred.

## What works (source-verified)

- `rankHaulDestinations` passes each buyer a `queuedBu` of farm bookings for the day plus a distance-scaled competitor share (`src/farmbench/tools/registry/logistics.ts:480`, `:495-528`), and `elevatorBuyerAlternatives` runs `elevatorQueueThroughput` on it (`src/farmbench/engine/elevator.ts:658-663`), subtracting `queueIdleCostCents` from net revenue (`:664`, `:668-675`) and reporting wait/accepted/deferred (`:684-691`).
- With an idle buyer (`queuedBu = 0`) the wait is zero. With a buyer whose queue is below 5,000 bu the whole queue is processed and the wait is zero (`elevator.ts:598-615`).
- A buyer with a queue above 5,000 bu gets a positive wait and a real idle cost in the ranking, so the ranking does prefer idle buyers in that case. The competitor share can be what pushes a buyer over the threshold.

## What is broken or missing for an agent

### N33-01 / queue - The ranked wait is never paid

When `queuedBu > 5,000`, `acceptedOfferedBu` is zero and `deferredOfferedBu > 0` (`elevator.ts:598-615`), so the booking gate and `settle_elevator` refuse the load (`logistics.ts:1354-1357`, `:1618-1632`). The idle cost that lowered that buyer's rank is never posted; the load simply cannot go there. The ranking and the settlement therefore disagree about what the wait costs: the rank treats it as a cash cost, the gate treats it as a hard block. See prompt 31's queue audit.

**Fix:** either charge the wait for the waiting hours when a load is deferred, or rank with the deferral (exclude buyers whose offered load would defer) and drop the idle-cost term.

## Evidence

- Source symbols: `elevatorQueueThroughput`, `elevatorQueueCost`, `queueIdleCostCents`, `rankHaulDestinations`.
- Live-caller chain: `rankHaulDestinations` (`logistics.ts:531`) -> `elevatorBuyerAlternatives` (`elevator.ts:619`) -> `elevatorQueueThroughput` (`:658`); gate: `settle_elevator` (`logistics.ts:1618`).
- No dispatcher probe was run.
