# Stage 4 — Buyer quote

Design intent: `sell_spot` must derive the quote from engine state and reject a caller-supplied price.

Current source: tool `sell_spot` at `src/farmbench/tools/registry/markets-tool-sell-spot.ts:103`. Any attempted price arg is refused with `INVALID_SALE` / `rejectionCode: 'CALLER_PRICING_IGNORED'` and echoed in `ignoredArgs` (`:187-199`). The price comes from `counterpartySalePriceCents` (`:206-215`) and is re-derived at settlement via `settledLotPriceCents` in `engine/markets.ts:838`. `spotQuoteForLot` (`markets.ts:721`) is the shared pre-sale authority; `get_spot_quote` exposes it read-only (`quotes.ts:109`).

Verdict: **works.** Caller prices fail closed and the graded, standing-adjusted engine quote is authoritative. Residual: the fallback schema still lists `priceCents` for `sell_spot` (`tools/input-schema-fallbacks.json`), which is misleading even though rejected — F13-05. [source-verified]
