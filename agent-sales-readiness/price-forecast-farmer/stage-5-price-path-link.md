# Stage 5 — Price path link

Does `stepMarketPrices` produce the close that the forecast is supposed to predict?

## Intent (docs)

[[lat.md/events-markets#Markets and prices]]: "Prices follow seeded seasonal and noise paths, and sales settle against inventory lots," with [[src/farmbench/engine/markets.ts#stepMarketPrices]] advancing the path and [[src/farmbench/engine/markets.ts#seasonalMarketFactor]] shaping it. A price forecast is supposed to predict a future value of exactly this path. [[lat.md/validity]] requires stream-addressed determinism so a predicted close can be checked.

## Reality (code)

**A real, deterministic evening close exists.** `stepMarketPrices` (`src/farmbench/engine/markets.ts:253-322`):

- returns immediately unless `phase === 'evening'` (`:266`), and de-duplicates when `lastClose` already matches `(yearIndex, day)` (`:267-269`);
- draws a seeded common shock and crop shocks via `normal(seed, 'markets', day, ...)` (`:272-280`, `:298-306`) with mean reversion and stationary variance (`:281-284`, `:307-308`);
- computes `target = basePriceCents * seasonalMarketFactor(crop, day, profiles)` (`:309-311`), writes `next[crop]` (`:312-315`) and returns `{ ...state, pricesCents: next, lastClose: { yearIndex, day } }` (`:317-321`).

**It has a live production caller.** `src/farmbench/engine/market-system.ts:135-141` calls it every tick with `(market, seed, clock.day, clock.phase, clock.yearIndex)`; the result feeds `newClose` (`:142-146`) and event pricing (`:147-154`). `marketPrice(state, crop)` (`markets.ts:324-327`) reads `pricesCents`, and `counterpartySalePriceCents` (`market-system.ts:819-833`) uses it as the sale base. Public re-exports exist at `src/farmbench/public/engine.ts:847` and `engine-markets.ts:64`.

**The link to forecasts is absent.** `forecastCalibrationReport` scores `dailyWeather`, never `pricesCents` or `lastClose` (Stage 4). `ForecastSubmission` carries a target day but no crop/commodity, so there is nothing to index the price path with. No code reads both a submission and a market close. The market path is therefore a perfectly good prediction target with no predictor attached.

**The evening close is genuinely used for settlement** through `sell_spot` → `counterpartySalePriceCents` (Stage 7), so this is not a dead mechanic — it is simply unconnected to the forecast channel.

## Runtime evidence

No probe possible (Stage 1). The seeded call chain and close shape are static facts; committing a per-day close artifact is part of the fix.

## Works / broken / missing

- **Works:** `stepMarketPrices` is live, seeded, de-duplicated and consumed by sales and events.
- **Broken:** nothing can submit a forecast of that close (no price variable) or score one (weather-only calibration).
- **Missing:** crop identity on submissions, a persisted historical close series keyed by `(crop, yearIndex, day)`, and a calibration branch that reads it.

## Fixes

See F-01, F-02 and F-05 in [findings-and-fixes.md](findings-and-fixes.md).
