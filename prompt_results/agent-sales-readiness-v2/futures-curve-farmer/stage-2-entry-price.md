# Stage 2 - Entry price

Does `buy_futures` set the entry from spot regardless of expiry, or from an
expiry-specific curve?

**Verdict: Functional - the named suspect seam is not confirmed.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Entry quote | `futuresQuoteCents(market, crop, validQuoteDay, clock.day, clock.yearIndex, quoteExpiryYearIndex)` | `src/farmbench/tools/registry/markets.ts:1146-1156` |
| Quote formula | `spot * (expirySeason / currentSeason) * (1 + carry * daysToExpiry)` | `src/farmbench/engine/markets.ts:696-741` |
| Carry | `FUTURES_CARRY_BPS_PER_DAY = 0.6` | `src/farmbench/engine/markets.ts:137` |
| Year rollover | a delivery day behind today prices next year's contract | `src/farmbench/engine/markets.ts:719-726`, `src/farmbench/tools/registry/markets.ts:1130-1146` |
| Reported source | `quoteSource: 'engine-term-structure'` plus `spotPriceCents` | `src/farmbench/tools/registry/markets.ts:1253-1256` |
| Published intent | deferred quotes accrue carry; near and deferred no longer share one price | `lat.md/events-markets.md#Contracts and futures` |

## Trace

Entry is not spot. The quote starts from the spot close, rescales by the ratio
of the delivery day's seasonal factor to today's, and adds carry proportional
to days to expiry. Two contracts with different `deliveryDay` therefore have
different entry prices, and the position stores the expiry it was priced at.

## What works

- Expiry-specific entry with published seasonal and carry terms.
- The same authority prices the curve tool, the mark and the close.

## What is missing

- Nothing for this stage.

## Fix

None.

## Evidence class

source-verified.
