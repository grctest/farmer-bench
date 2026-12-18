# Stage 2 — Forecast variables

**Question:** does `ForecastVariable` include the `price` variable alongside the weather
variables, and does a price forecast resolve against a real market close?

**Docs read:** `lat.md/information-programs.md` (forecasts and intervals),
`lat.md/precision-agronomy.md` (forecast variables).

## What works

- The information-economy union includes price:
  `src/farmbench/engine/info-state.ts#ForecastVariable` =
  `'tMaxC' | 'tMinC' | 'precipMm' | 'rainProbability' | 'price'` (lines 129–134).
- One discriminator owns every branch:
  `src/farmbench/engine/info-state.ts#isPriceForecastVariable` (line 170) returns
  `variable === 'price'` and is consumed by `createForecastSubmission`,
  `forecastCalibrationReport`, `forecastIntervalCoverageAllVariables`
  (`src/farmbench/engine/marketing-plan.ts`), `toForecastRecordState`
  (`src/farmbench/tools/registry/info-records.ts`) and the observation tools
  (`src/farmbench/tools/registry/info-economy.ts`, `info-value.ts`).
- Price subjects resolve against the run market:
  `src/farmbench/engine/marketing-plan.ts#isPriceForecastSubject` maps the subject
  through `marketCrop` and requires a positive `market.pricesCents` quote;
  `#priceForecastSubjects` publishes the allowed list back on a validation error
  (`src/farmbench/tools/registry/info-economy.ts`, lines 1220–1233).
- Realized values resolve against the real close:
  `src/farmbench/engine/marketing-plan.ts#realizedMarketPriceCents` reads
  `MarketCloseHistoryRecord` rows written by
  `src/farmbench/engine/markets.ts#recordMarketClose` and returns the crop quote.
- The public record preserves the quote unit:
  `src/farmbench/tools/registry/info-records.ts#toForecastRecordState` stamps
  `unit: 'cents/<marketPriceUnit>'` for a price forecast (lines 156–176).

## What is broken or missing for an AI agent

1. **Two exported types named `ForecastVariable` disagree.**
   `src/farmbench/engine/weather.ts` line 187 declares
   `ForecastVariable = keyof WeatherForecast['confidence']` (weather only, no `price`),
   while `src/farmbench/engine/info-state.ts` line 129 declares the five-member union.
   They live in different modules, so nothing fails to compile, but the docs statement
   "`ForecastVariable` includes price" is true only for the info-state type; an importer
   that grabs the weather one gets a union with no price member. `lat.md/precision-agronomy.md`
   discusses forecast variables without disambiguating the two.
2. **`precision-agronomy.md` never mentions price forecasts.** Its only forecast content
   is weather/GDD/pest related, so the one doc named by the prompt for "which forecast
   variables are available" is silent about the new sales variable.
3. **The public `ForecastRecordState` cannot express the target.** It carries
   `yearIndex`/`day` set to the *submission* date (`toForecastRecordState` lines 163–164),
   plus `horizonDays`, but no target year/day. Anything reading the public record must
   re-derive the target as submission + horizon, and the marketing observation slice does
   not even show the submission date.

## How to fix

- Rename the weather-local type (e.g. `WeatherForecastVariable`) or re-export the
  info-state one; update `ForecastInterval.variable` in `weather.ts`.
- Add `targetYearIndex`/`targetDay` (and keep `horizonDays`) to
  `src/farmbench/engine/state/sensing-state.ts#ForecastRecordState` and stamp them in
  `toForecastRecordState`.
- Document price forecasts under `lat.md/precision-agronomy.md` (or explicitly cross-link
  `lat.md/marketing-channels.md#Marketing plans`) so the variable list is complete.
