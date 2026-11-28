# Stage 5 — Queue interaction

Design intent: a busy buyer should rank below an idle one and pay a real queue cost.

**Status: idle cost is priced into ranking and cash. (source-verified)**

`elevatorQueueThroughput` (`src/farmbench/engine/elevator.ts:545-582`) processes the existing queue before the offered load, returning `acceptedOfferedBu`, `deferredOfferedBu` and `queueWaitHours`. `elevatorBuyerAlternatives` calls it per buyer (`:624-629`), passes wait to `queueIdleCostCents` (`:100-108`) and subtracts idle cost from net revenue (`:631-639`). The same wait reaches cash: `settle_elevator` uses `unifiedReceivingQueue` (`logistics.ts:1486-1493`), refuses a deferred load (`DELIVERY_DEFERRED`, `:1495-1507`), and posts `queueCostCents` as `marketing` debit / `cash` credit (`:1801-1821`). `get_elevator_matrix` prints the queue inputs for the chosen buyer (`:849-853`).

**No finding.**

Live chain: `elevatorBuyerAlternatives` (`elevator.ts:624`) → `elevatorQueueThroughput` (`:545`) → `queueIdleCostCents` (`:100`) → `netRevenueCents` (`:631`); settlement cash at `logistics.ts:1803`.
