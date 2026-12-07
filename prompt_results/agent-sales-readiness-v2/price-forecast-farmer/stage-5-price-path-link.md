# Stage 5 - Price path link

Does `stepMarketPrices` produce the close that the forecast is supposed to
predict?

**Verdict: Fully functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Stepper | advances once per evening, idempotent by `lastClose` | `src/farmbench/engine/markets.ts:498-572` |
| Close written | `pricesCents`, `basePricesCents`, `lastClose` | `markets.ts:566-571` |
| Close recorded | `recordMarketClose` appends bounded history | `markets.ts:78-94` |
| History caller | market system on evening close | `src/farmbench/engine/market-system.ts:385` |
| Calibration resolver | reads that history | `marketing-plan.ts:104-151` |
| Sale quote | reads the same `pricesCents` | `markets.ts:574-577`, `:763-814` |

## Trace

The evening close writes `pricesCents` and appends a `MarketCloseHistoryRecord`
with the day's prices. The forecast calibration resolver reads the same history,
and `sell_spot` prices from the same `pricesCents`. So the value a price forecast
predicts is exactly the value a sale would realize on that day.

## What works

- One price authority shared by settlement, observation and calibration.
- Idempotent close prevents intra-day drift.

## What is missing

- A target day in the future has no recorded close yet, so a forecast is only
  verifiable after the run passes that day and the record is still inside the
  history window (PF-2).

## Fix

Keep a separate bounded forecast-verification history keyed by target day, or
record closes for the whole year (365 entries) so a within-year forecast is
always verifiable.

## Evidence class

source-verified.
