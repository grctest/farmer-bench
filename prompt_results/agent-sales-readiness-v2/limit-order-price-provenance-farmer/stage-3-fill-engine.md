# Stage 3 - Fill engine

Is there any live caller that fills a resting limit or stop order against the
daily close?

**Verdict: Functional for limit orders; stop orders absent.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Engine | `settleLimitOrdersNight` | `src/farmbench/engine/market-system.ts:1685-1835` |
| Caller | Night branch of the market system | `src/farmbench/engine/market-system.ts:559` |
| Fill gate | lot exists, handling passes, qty > 0, limit > 0, `quoteCents >= limitCents` | `src/farmbench/engine/market-system.ts:1762-1769` |
| Quote | `spotQuoteForLot(..., COUNTERPARTY.elevator)` per lot | `src/farmbench/engine/market-system.ts:1738-1742` |
| Crossing threshold | caller limit is only compared, never the settled price | `src/farmbench/engine/market-system.ts:1794-1803` |
| Expiry | unfilled orders expire at the due Night with a notice | `src/farmbench/engine/market-system.ts:1816-1826` |
| Stop orders | none | `src/farmbench/engine/market-system.ts` has no stop branch |

## Trace

The fill engine is real and runs every Night: it resolves a saleable bushel lot (respecting crop-share and haul reservations), computes the authoritative spot quote, and fills when the quote crosses the limit. The caller's price is a threshold, not the settlement price - the sale posts at `quoteCents`. Unfilled orders that reach the due day are removed with an `LIMIT_ORDER_EXPIRED` notice. There is no stop/stop-limit path.

## What works

- Limit orders genuinely fill and settle.
- Ornamental and blocked lots are rejected at the queue head with a notice.

## What is broken

- No stop orders (LO-3).

## Fix

Add a `stop_order` kind with an inverse crossing rule (`quote <= stop` for a sell) and the same Night settlement.

## Evidence class

source-verified.
