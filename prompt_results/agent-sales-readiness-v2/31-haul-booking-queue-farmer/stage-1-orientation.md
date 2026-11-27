# Stage 1 — Orientation

**Status: works.**

The read-only `get_elevator_matrix` tool (`src/farmbench/tools/registry/logistics.ts:754-888`, `readOnly:true` at `:763`) surfaces everything needed before booking: ranked destinations with `netRevenueCents`, `premiumCentsPerBu`, `basisCentsPerBu`, `discountCents`, `dryingCents`, `transportCostCents`, `queueWaitHours`, `queueIdleCostCents`, `acceptedTodayBu`, `deferredBu` and `remainingCapacityBu` (`:865-883`), plus per-destination `receivingDestinations` capacities (`:859-862`), `farmBookedBu`, `npcBookedBu` and `queuedBu` (`:851-853`). It calculates the queue from `unifiedReceivingQueue` (`:818-823`) and previews a ticket at `:824-832`.

Observation itself exposes lot moisture/dockage (`engine/observe-views.ts:651-677`) and an elevator slice (`:1207`); buyer standing is readable via `get_market_standing` (`tools/registry/market-channels.ts:311-330`).

**No finding.** The agent can rank destinations by freight and wait before it commits a slot. Live-caller chain: `get_elevator_matrix` (`:754`) → `rankHaulDestinations` (`:798`) → `elevatorBuyerAlternatives` (`engine/elevator.ts:585`) → `elevatorQueueThroughput` (`elevator.ts:545`). Source-verified, not runtime-probed.
