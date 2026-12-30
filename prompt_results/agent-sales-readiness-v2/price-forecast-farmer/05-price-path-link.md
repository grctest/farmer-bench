# 05 — Price path link

## The path

1. `src/farmbench/engine/markets.ts#stepMarketPrices` (line 582) advances the
   seeded mean-reverting market. It is a no-op unless `phase === 'evening'`,
   and is idempotent per year/day through `state.lastClose`.
2. `src/farmbench/engine/market-system.ts#createMarketSystem` calls
   `stepMarketPrices` (line 489) and, when a new close is observed, calls
   `recordMarketClose` (line 533).
3. `recordMarketClose` (`src/farmbench/engine/markets.ts:81`) writes the day's
   `pricesCents` into `state.market.closeHistory`, retaining the newest
   `MARKET_CLOSE_HISTORY_LIMIT = 3650` entries (`markets.ts:38`).
4. Forecast resolution reads `closeHistory` through
   `cachedPriceResolver(closeHistory)` (`marketing-plan.ts:127`). The
   deterministic replay fallback (`marketClosesForDay`) is opt-in and is not
   used by the live tools, matching the documented rule that verification uses
   only bounded realized closes retained by `recordMarketClose`.

The market-rhythm path also avoids overwriting the day's close: if a report
rewrites prices after the evening close, it records the pre-report close first
(`src/farmbench/engine/market-rhythm.ts`, lines ~259–271).

## Runtime probe (`--seed 1`)

- Advanced the session to day 4 after submitting a day-3 corn price forecast:
  `closeHistory` row for day 3 had `pricesCents.corn = 461`.
  `get_forecast_calibration` reported `actual = 461`.
- Separately, a day-10 forecast resolved to `actual = 472`, equal to the
  recorded day-10 close.

The close the forecast predicts is therefore a real engine-derived price, not
a synthetic or caller-supplied number.

## Assessment

The price path link **works as documented**. No defect in
`stepMarketPrices` / `recordMarketClose` was found for this lens. The failure
downstream is that nothing in the sale path consumes either the forecast or its
calibration (see [06-forecast-driven-sale.md](06-forecast-driven-sale.md)).
