# Stage 4 — Queue

Design intent: `marketing-channels#Elevator and freight` requires a real queue wait that delays settlement and changes net revenue.

**Status: real wait and idle charge; deferred loads blocked. (source-verified)**

`elevatorQueueThroughput` (`src/farmbench/engine/elevator.ts:545-582`) allocates a receiving day between the existing queue and the offered load, returning `acceptedOfferedBu`, `deferredOfferedBu`, `remainingQueueBu` and `queueWaitHours`; `elevatorQueueCost` (`:149-174`) prices the wait via `queueIdleCostCents`.

Live consumers: `haul_load` computes `unifiedReceivingQueue` and calls `elevatorQueueCost` (`logistics.ts:989-993`), reporting `queuedBu`, `queueWaitHours`, `queueIdleCents`, `acceptedBu` and `deferredBu`; `sell_spot` computes a delivery queue under enforcement and returns `DELIVERY_DEFERRED` when deferred (`markets-tool-sell-spot.ts:579-608`) while posting idle cost to cash (`:676-706`); `settle_elevator` refuses a deferred load (`logistics.ts:1495-1507`) and charges `queueCostCents` to cash (`:1801-1821`); `elevatorBuyerAlternatives` subtracts queue idle cost from net revenue (`elevator.ts:624-638`). Competitor occupancy feeds `queuedBu` via `competitorQueueBuForDay` (`logistics.ts:282`, `:472`).

**No finding.** Queue wait changes ranking, can block settlement and reduces cash.

Live chain: `elevatorQueueThroughput` (`elevator.ts:545`) → `elevatorQueueCost` (`:149`) → `haul_load` (`logistics.ts:991`) / `sell_spot` (`:589`) / `settle_elevator` (`:1493`).
