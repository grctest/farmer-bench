# Stage 4 — Engine quote

**Status: one authoritative chain is live; the raw engine helper is capped but still price-accepting.**

The quote chain is:

1. `counterpartySalePriceCents` (`src/farmbench/engine/market-system.ts:1040-1061`) reads `marketPrice(market, crop)` from persisted market state, rejects a unit mismatch (`expectedUnit`) with 0, and multiplies by `getBuyerStanding(...).priceMultiplier`. Called by `sell_spot` at `tools/registry/markets-tool-sell-spot.ts:206-210`.
2. `settledLotPriceCents` (`engine/market-sale-paths.ts:205-290`) applies the canonical grade haircut, caps the lot's booked value at the graded market quote (`Math.min`, `:271-276`), and applies reputation and delivery-miss penalties (`:230-244`). Called by `sell_spot` at `:522-557` and by `spotQuoteForLot` at `engine/markets.ts:763-780`.
3. `sellSpotLot` (`engine/markets.ts:794-928`) calls `spotQuoteForLot` at `:838-843`, fails closed on an unpriced crop (`:844-848`), and caps the price at `authoritativeQuote × 2`, always using the authoritative price for sample-grade lots (`:849-856`). It posts cash and consumes inventory at `:857-927`.

The live `sell_spot` path hands `sellSpotLot` the engine-derived `effectivePrice` (`markets-tool-sell-spot.ts:558-575,613-635`), so a caller value never reaches the settlement argument.

**Finding (medium, source-verified):** `sellSpotLot` is publicly re-exported and accepts any positive price up to 2× the authoritative quote (`markets.ts:815,849-856`). A direct engine caller can still inflate proceeds by up to 100% of the quote. The public tool surface is safe, but the "no path may mint cash" invariant is enforced at the tool boundary plus a 2× cap, not at the engine boundary. Fix: drop the price argument from `sellSpotLot` (or require an explicit engine-authorised quote token) so all callers settle from `spotQuoteForLot`.

**Resolved since the older v2 sweep:** `spotQuoteForLot` is now used by both observation (`observe-views.ts:648`) and settlement (`markets.ts:838`); the earlier "quote drift" finding no longer holds for `spotQuoteCentsPerUnit` (it still holds for `netQuoteCentsPerUnit`, stage 1).

Live-caller chain: `sell_spot` (`:206`, `:522`, `:625`) → `counterpartySalePriceCents`/`settledLotPriceCents` → `sellSpotLot` (`:838`) → `spotQuoteForLot`. Source-verified, not runtime-probed.
