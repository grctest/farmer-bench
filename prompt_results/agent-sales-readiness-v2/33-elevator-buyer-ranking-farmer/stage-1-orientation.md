# Stage 1 — Orientation

**Status: works.**

`get_elevator_matrix` (`src/farmbench/tools/registry/logistics.ts:754-888`, `readOnly:true`) exposes for every eligible channel: `buyerId`, `disposition`, `netRevenueCents`, `premiumCentsPerBu`, `basisCentsPerBu`, `discountCents`, `dryingCents`, `transportCostCents`, `queueWaitHours`, `queueIdleCostCents`, `acceptedTodayBu`, `deferredBu` and `remainingCapacityBu` (`:865-883`). It also returns `marketQuoteCentsPerBu`, `realizedPriceCentsPerBu`, `rankedBuyerId`, `dest` and the full `ticketLines`/`settlementCents` preview (`:833-864`).

Observation supplies lot moisture and grade (`engine/observe-views.ts:651-677`), and `get_market_standing` (`tools/registry/market-channels.ts:311-330`) exposes buyer standing and blacklist state that feed basis.

**No finding.** The agent can enumerate buyer alternatives and compare net revenue before committing grain. Live-caller chain: `get_elevator_matrix` (`:754`) → `rankHaulDestinations` (`:798`) → `elevatorBuyerAlternatives` (`engine/elevator.ts:585`). Source-verified, not runtime-probed.
