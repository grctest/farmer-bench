# Clock, year rollover, and weather continuity

Docs: `lat.md/simulation.md#Absolute day and horizons`, `#Tick ordering`; `lat.md/weather.md#Climate regimes`, `#Daily weather`.
Source: `src/farmbench/core/calendar.ts#absoluteRunDay`, `src/farmbench/engine/clock.ts#clockAtTick`/`advancePhase`, `src/farmbench/engine/weather.ts#dailyWeather`/`climateRegimeForYear`/`weatherYearFor`.

## Observed (source-verified)

### Rollover is exact and validated

- `absoluteRunDay(yearIndex, day)` = `yearIndex * 365 + day - 1` and rejects a negative/non-safe year or a day outside 1..365 (calendar.ts:78-86). Zero-based coordinate, while the engine clock is one-based - documented, not an off-by-one.
- `clockAtTick(tick)` divides by `PHASES_PER_DAY` and `DAYS_PER_CROP_YEAR`, rejecting non-safe/negative ticks (clock.ts:82-97).
- `advancePhase` rolls day 365 night into `yearIndex + 1`, day 1, morning (clock.ts:119-131), so the year boundary is one tick, not a skipped day.
- Property tax is year-index guarded (`propertyTaxAccrualYearIndex !== clock.yearIndex`, property-tax.ts:37-41), so it accrues once per crop year, not once per run or once per day.

### Climate regimes are year-addressed

`climateRegimeForYear` draws on `uniform(seed,'weather',yearIndex,'climate-regime',0)` (weather.ts:1025-1035) and validates a non-negative safe year index, so year 2 can differ from year 1.

### Base weather repeats each year

`dailyWeather(seed, day, regime)` draws every stochastic component with the day only - `uniform(seed,'weather',day,'day',n)` (weather.ts:433-435, 462, 478-482), no `yearIndex` in the coordinate. `weatherYearFor` even pins the regime year for the whole path to `climate.regime.startedYearIndex` (weather.ts:1707-1727). Consequently the base temperature/precipitation/humidity sequence for day N is identical in every crop year for one seed; only regime-driven shifts and state-dependent effects make years differ.

## Verdict

Rollover: **guarded**. Weather year variation: **weak** - no year coordinate in the draw (see findings).
