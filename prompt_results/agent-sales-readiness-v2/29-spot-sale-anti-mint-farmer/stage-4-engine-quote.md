# Stage 4 — Engine quote

Design intent: `events-markets#Markets and prices` + `enterprise-economics#Chains and sale paths` require one authoritative per-unit price to reach cash.

**Status: one authoritative chain is live; the raw engine helper is capped but still price-accepting. (source-verified)**

1. `counterpartySalePriceCents` (`engine/market-system.ts:1040-1061`) reads `marketPrice` from persisted market state, rejects a unit mismatch with 0, and multiplies by `getBuyerStanding(...).priceMultiplier`. Called at `markets-tool-sell-spot.ts:206-210`.
2. `settledLotPriceCents` (`engine/market-sale-paths.ts:205-290`) applies the canonical grade haircut, caps booked lot value at the graded market quote (`Math.min`, `:271-276`) and applies reputation/delivery-miss terms (`:230-244`). Called at `markets-tool-sell-spot.ts:522-557` and `engine/markets.ts:763-780`.
3. `sellSpotLot` (`engine/markets.ts:794-928`) calls `spotQuoteForLot` at `:838-843`, fails closed on an unpriced crop (`:844-848`), caps price at `authoritativeQuote × 2` with sample-grade forced to the quote (`:849-856`), and posts cash/inventory at `:857-927`.

The live tool hands `sellSpotLot` the engine-derived `effectivePrice` (`:558-575,613-635`), so no caller value reaches settlement.

**Finding (medium, source-verified):** `sellSpotLot` is publicly re-exported (`public/engine.ts:817`, `public/engine-markets.ts:63`) and accepts any positive price up to 2× the quote (`:815,849-856`), with many live engine callers (`marketing-contracts.ts:1146`, `market-system.ts:1347`, `logistics.ts:1764`, `markets-tool-sell-spot.ts:625`, `community.ts:582,926`, `advanced-systems.ts:625`, `lease-engine.ts:1113`, `markets.ts:181,624`). A direct engine caller can still inflate proceeds up to 100%. Fix: remove the price parameter and settle unconditionally at `authoritativeQuote.priceCentsPerUnit`; keep any premium as an engine-derived adjustment inside `spotQuoteForLot`.

Resolved: earlier quote-drift finding for `spotQuoteCentsPerUnit` no longer holds — it is sourced from `spotQuoteForLot` at both observation and settlement (the surviving drift is `netQuoteCentsPerUnit`, stage 1).

Live chain: `sell_spot` → `counterpartySalePriceCents`/`settledLotPriceCents` → `sellSpotLot` → `spotQuoteForLot`.
