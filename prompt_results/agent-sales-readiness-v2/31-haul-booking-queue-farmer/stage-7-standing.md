# Stage 7 — Standing

**Status: standing changes are observable and priced into later sales.**

`deliveryWindowStandingDelta` (`src/farmbench/engine/direct-channels.ts:199-205`) returns +2 for an on-time day and `-min(15, 5 + ceil(daysLate))` for a late window, clamped to 0..100 by `clampStanding` (`:207-210`). The night sweep writes it to `extendedSystems.marketSalePaths.counterpartyStanding` (`market-system.ts:760-785`).

Standing reaches price and observable state through several live paths:

- `getBuyerStanding` (`engine/buyer-standing.ts`) feeds `counterpartySalePriceCents` (`market-system.ts:1059-1060`) and `settledLotPriceCents` (`market-sale-paths.ts:230-244`).
- `rankHaulDestinations` derives regional basis from standing via `BUYER_BASIS_CENTS_PER_STANDING_POINT = 2` (`logistics.ts:346-383`), so a missed window changes the next ranking.
- `get_market_standing` (`tools/registry/market-channels.ts:311-330`) exposes `defaults`, `blacklistedBuyers`, `counterpartyStanding` and `directSales`.
- `settle_elevator` reports `buyerReputationScore`, `buyerStanding`, `buyerStandingMultiplier` and `deliveryMissPenaltyCents` (`logistics.ts:1917-1930`).

**No defect in the standing propagation itself**; the defect is the caller-date input in stage 6. Because a standing change lowers future quotes, the caller-date seam is a price lever, not just a display artifact. Live-caller chain: `applyDeliveryWindowMisses` (`market-system.ts:743`) → `counterpartyStanding` → `getBuyerStanding` → `counterpartySalePriceCents` (`:1040`) and `deriveBuyerTerms` (`logistics.ts:354`). Source-verified, not runtime-probed.
