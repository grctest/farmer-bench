# Stage 2 — Entry price

The named v1 seam — "every futures entry uses spot regardless of expiry" — is **fixed** in current source. `buy_futures` now prices from an expiry-aware term structure and discloses the quote source. The residual gap is that this better price can only be discovered after the trade is committed.

## What works

- `buy_futures` parses `deliveryDay`, resolves the expiry year (rolling to next year when the day has passed), validates 1..365, and calls `futuresQuoteCents(market, crop, validQuoteDay, state.clock.day, state.clock.yearIndex, quoteExpiryYearIndex)` (`src/farmbench/tools/registry/markets.ts:690-714`). [[lat.md/events-markets#Contracts and futures]]
- `futuresQuoteCents` derives the price from the engine spot, the seasonal factor at delivery vs today, and bounded daily carry (`src/farmbench/engine/markets.ts:467-487`), with a hard floor of 1 cent. A zero/invalid quote returns `INVALID_HEDGE` (`registry/markets.ts:715-721`).
- `notionalCents = qty × entryPrice` and the 8% margin are computed from this deferred quote (`:735-739`), so carry affects cash at entry, not just P&L. The result reports `quoteSource:'engine-term-structure'`, `spotPriceCents` and the full position (`:800-809`).

## What is broken or missing for an AI agent

- The agent cannot preview the deferred quote: `futuresQuoteCents` has no tool exposure (Stage 1). It must commit margin to learn the entry price.
- The seasonal factor uses `DEFAULT_PRICE_PROFILES` from the market state (`markets.ts:469-471`), which are catalog-overridden at run start (`src/farmbench/engine/scenario.ts:376-398,494`); the result does not echo the per-crop profile or `priceProvenance`, so the agent cannot audit *why* two expiries differ. [[lat.md/catalog-domains#Products, markets, and finance]]

## How to fix

Add `get_futures_curve` (Stage 1) and echo `carryCents`, `seasonalFactorDelivery`, `seasonalFactorToday` and `priceProvenance` in the `buy_futures` result; add a fixed-seed assertion that two expiries quote differently on seed 1.

## Evidence

- `src/farmbench/tools/registry/markets.ts:690-721,735-739,800-809`; `src/farmbench/engine/markets.ts:450-488`; `src/farmbench/engine/scenario.ts:376-398,494`.
- Probe unavailable; source-verified with live-caller chain.
