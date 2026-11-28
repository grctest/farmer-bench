# Stage 7 — Standing

Design intent: `community-welfare#Counterparty reputation` requires the standing change to be observable and priced into later sales.

**Status: standing changes are observable and priced. (source-verified)**

`deliveryWindowStandingDelta` (`src/farmbench/engine/direct-channels.ts:199`) returns +2 on time and `-min(15, 5 + ceil(daysLate))` when late, clamped by `clampStanding` (`:207-210`). The night sweep writes it to `extendedSystems.marketSalePaths.counterpartyStanding` (`market-system.ts:760-785`).

Standing reaches price and observable state through live paths: `getBuyerStanding` (`engine/buyer-standing.ts`) feeds `counterpartySalePriceCents` (`market-system.ts:1059-1060`) and `settledLotPriceCents` (`market-sale-paths.ts:230-244`); `rankHaulDestinations` derives regional basis from standing (`BUYER_BASIS_CENTS_PER_STANDING_POINT = 2`, `logistics.ts:346-383`); `get_market_standing` (`market-channels.ts:311`) exposes `defaults`, `blacklistedBuyers`, `counterpartyStanding` and `directSales`; `settle_elevator` reports `buyerReputationScore`, `buyerStanding` and `deliveryMissPenaltyCents` (`logistics.ts:1917-1930`).

**No defect in propagation itself**; the defect is the caller-date input in stage 6. Because a standing change lowers future quotes, that seam is a price lever, not a display artifact.

Live chain: `applyDeliveryWindowMisses` (`:743`) → `counterpartyStanding` → `getBuyerStanding` → `counterpartySalePriceCents` (`:1040`) and `deriveBuyerTerms` (`logistics.ts:354`).
