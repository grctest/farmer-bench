# Stage 4 — Engine quote

Question: trace `sellSpotLot` and `counterpartySalePriceCents` to the single authoritative per-unit
price actually paid.

## What works

- **source-verified** `sellSpotLot` (`src/farmbench/engine/markets.ts:932`) is the settlement authority: it validates a real lot of the named crop with sufficient unreserved quantity, re-checks graded-lot holds, resolves an authoritative quote via `spotQuoteForLot`, and derives `settlementPriceCents` from that quote unless a state-derived price is explicitly passed.
- **source-verified** It has multiple live callers: `lease-engine.ts:1333`, `market-system.ts:1792`,
  `marketing-contracts.ts:1259`, `advanced-systems.ts:740`, `community.ts:732`, `:1102`,
  `logistics.ts:1907`, `market-channels.ts:1259` and `markets-tool-sell-spot.ts:769`.
- **source-verified** The tool passes `priceIsStateDerived = true` only after building
  `effectivePrice` from `settledPricing.priceCentsPerUnit` (canonical lot quote), the certification
  premium and the capped advice multiplier (`markets-tool-sell-spot.ts:690-770`).

## What is broken

- **source-verified** `counterpartySalePriceCents` (`src/farmbench/engine/market-system.ts:1450`) has
  no live caller; the tool applies standing directly (`destStanding.priceMultiplier`,
  `markets-tool-sell-spot.ts:461`). The documented "single authority" is therefore duplicated.
- **source-verified** In `sell_spot`, the destination quote falls back to the caller `price` when
  `rawQuote` is 0 (`markets-tool-sell-spot.ts:461`). The fallback only feeds the unit-conversion
  branch, and final settlement still uses `settledPricing`, but it is a caller value in the price
  chain.

Fix: use `counterpartySalePriceCents` as the one quote authority and remove the caller-price
fallback (refuse instead when the market has no quote).
