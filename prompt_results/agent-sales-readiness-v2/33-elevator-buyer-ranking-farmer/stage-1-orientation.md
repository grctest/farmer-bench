# Stage 1 — Orientation

Design intent: `marketing-channels#Elevator and freight` and `events-markets#Supply shocks and competitors` require basis, freight, occupancy and queue to be visible before a sale.

**Status: works. (source-verified)**

The read-only `get_elevator_matrix` (`src/farmbench/tools/registry/logistics.ts:757`) exposes per channel `buyerId`, `disposition`, `netRevenueCents`, `premiumCentsPerBu`, `basisCentsPerBu`, `discountCents`, `dryingCents`, `transportCostCents`, `queueWaitHours`, `queueIdleCostCents`, `acceptedTodayBu`, `deferredBu` and `remainingCapacityBu`, plus `marketQuoteCentsPerBu`, `realizedPriceCentsPerBu`, `rankedBuyerId`, `dest` and a ticket preview. Observation supplies lot moisture/grade (`engine/observe-views.ts:651-679`); `get_market_standing` (`market-channels.ts:311`) exposes standing/blacklist feeding basis.

**No finding.** The agent can compare alternatives before committing grain.

Live chain: `get_elevator_matrix` (`:757`) → `rankHaulDestinations` (`:798`) → `elevatorBuyerAlternatives` (`engine/elevator.ts:585`).
