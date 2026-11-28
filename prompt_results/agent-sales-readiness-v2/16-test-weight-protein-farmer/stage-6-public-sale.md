# Stage 6 — Public sale

Design intent: the spot-sale tool must use the engine-derived quality price and reject caller prices.

Current source: `sell_spot` (`tools/registry/markets-tool-sell-spot.ts:103`) rejects any caller price arg with `INVALID_SALE`/`CALLER_PRICING_IGNORED` (`:187-199`). Price derives from `counterpartySalePriceCents` (`:206-215`) and is re-derived at settlement via `settledLotPriceCents` (`engine/markets.ts:838`), which applies `qualityAdjustedPriceCents` (`market-sale-paths.ts:215-218`) to the lot's graded price. `get_spot_quote` (`quotes.ts:109`) exposes the same chain read-only.

Verdict: **works.** No caller-supplied quality or price can mint money. (Fallback schema still lists `priceCents`; the tool fails closed.) [source-verified]
