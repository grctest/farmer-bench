# Stage 1 — Orientation

Design intent: `marketing-channels#Elevator and freight` and `machinery-labor#Fuel and logistics` require slot availability, queue depth and freight to be visible before a booking.

**Status: works. (source-verified)**

The read-only `get_elevator_matrix` (`src/farmbench/tools/registry/logistics.ts:757`, `readOnly:true`) surfaces ranked destinations with `netRevenueCents`, `premiumCentsPerBu`, `basisCentsPerBu`, `discountCents`, `dryingCents`, `transportCostCents`, `queueWaitHours`, `queueIdleCostCents`, `acceptedTodayBu`, `deferredBu` and `remainingCapacityBu`, plus per-destination capacities, `farmBookedBu`, `npcBookedBu` and `queuedBu`. It derives the queue via `unifiedReceivingQueue` and previews a ticket through `buildSettlementTicket` at `:824`. Observation exposes lot moisture/dockage (`engine/observe-views.ts:651-679`); buyer standing is readable via `get_market_standing` (`tools/registry/market-channels.ts:311`).

**No finding.** The agent can rank destinations by freight and wait before committing a slot.

Live chain: `get_elevator_matrix` (`:757`) → `rankHaulDestinations` (`:798`) → `elevatorBuyerAlternatives` (`engine/elevator.ts:585`) → `elevatorQueueThroughput` (`elevator.ts:545`).
