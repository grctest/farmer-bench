# Stage 5 — Queue interaction

**Status: idle cost is priced into the ranking and into cash.**

`elevatorQueueThroughput` (`src/farmbench/engine/elevator.ts:545-582`) processes the existing queue before the offered load and returns `acceptedOfferedBu`, `deferredOfferedBu` and `queueWaitHours`. `elevatorBuyerAlternatives` calls it per buyer (`:624-629`) and passes `queueWaitHours` to `queueIdleCostCents` (`:100-108`), subtracting the idle cost from `netRevenueCents` (`:631-639`). Busy buyers therefore rank lower than idle ones at equal headline price.

The same wait reaches cash: `settle_elevator` uses `unifiedReceivingQueue` (`logistics.ts:1486-1493`), refuses a deferred load with `DELIVERY_DEFERRED` (`:1495-1507`), and posts `queueCostCents` as a `marketing` debit / `cash` credit (`:1801-1821`). `get_elevator_matrix` prints `queueWaitHours`, `queueIdleCostCents`, `npcBookedBu` and `farmBookedBu` for the chosen buyer (`:849-853`), so the agent sees the ranking inputs.

**No finding.** Live-caller chain: `elevatorBuyerAlternatives` (`elevator.ts:624`) → `elevatorQueueThroughput` (`:545`) → `queueIdleCostCents` (`:100`) → `netRevenueCents` (`:631`); settlement cash at `logistics.ts:1803`. Source-verified, not runtime-probed.
