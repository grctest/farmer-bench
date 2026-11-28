# Stage 3 — Fill engine — limit-order-price-provenance farmer

**Status: WORKS — a real fill engine is wired at Night; its price authority differs from `sell_spot`.**

## What works
- `settleLimitOrdersNight` (`engine/market-system.ts:1252-1404`) evaluates resting orders at the Night close: it rejects ornamental lots, applies lien/identity/finished-good/severe-moisture gates, fills when `quoteCents >= limitCents` via `sellSpotLot`, posts `LIMIT_ORDER_FILLED`, updates buyer standing, and expires unfilled orders. It is called on the live nightly path (`market-system.ts:329`). (**source-verified**)
- Design anchor: `lat.md/events-markets.md` (limit fills are night-only work). (**source-verified**)

## Broken / missing
- The fill price is `quoteCents = marketPrice(market, crop)` (`:1300-1302`) passed directly to `sellSpotLot` (`:1346-1357`), bypassing `engine/markets.ts#spotQuoteForLot`, which applies grade and buyer-standing adjustments for `sell_spot`. The same lot can settle at two different prices by sale path. (**source-verified**)
- No stop trigger exists. (**source-verified**)

## Fix
- Route limit fills through `spotQuoteForLot` (or a shared `settledLotPriceCents` helper) so one grade-adjusted price authority serves spot, limit and futures paths.

## Evidence
- `engine/market-system.ts#settleLimitOrdersNight` (caller `#createMarketSystem` at `:329`) vs `engine/markets.ts#spotQuoteForLot`, `#sellSpotLot`.
