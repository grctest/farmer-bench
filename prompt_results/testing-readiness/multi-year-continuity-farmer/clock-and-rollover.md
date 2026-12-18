# Clock, year rollover, and weather continuity

Docs: `lat.md/simulation.md#Absolute day and horizons`, `#Tick ordering`, `#Phase clock`; `lat.md/weather.md#Climate regimes`, `#Daily weather`.

Source: `src/farmbench/core/calendar.ts#absoluteRunDay`, `src/farmbench/engine/clock.ts#clockAtTick`/`#advancePhase`, `src/farmbench/engine/weather.ts#climateRegimeForYear`/`#weatherYear`/`#weatherYearFor`/`#dailyWeather`.

## Runtime-probed (seed 1)

The boundary was probed by creating a real run, positioning the clock at year 0 day 365 evening with a consistent tick, and running the genuine evening and Night ticks:

| tick | clock | absolute run day |
|---|---|---|
| 1456 | y0 d365 morning | 364 |
| 1457 | y0 d365 afternoon | 364 |
| 1458 | y0 d365 evening | 364 |
| 1459 | y0 d365 night | 364 |
| 1460 | y1 d1 morning | 365 |
| 1461 | y1 d1 afternoon | 365 |
| 1464 | y1 d2 morning | 366 |

- `absoluteRunDay(0,1)=0`, `absoluteRunDay(0,365)=364`, `absoluteRunDay(1,1)=365`: the zero-based coordinate is continuous across the boundary; the one-based engine clock is not off by one, it is a different coordinate by design (`calendar.ts:78-86`).
- `clockAtTick` inverts the same arithmetic (`clock.ts:82-97`), and the real tick advanced y0 d365 night -> y1 d1 morning with no skipped or repeated day (`clock.ts:119-131`).
- The same probe run twice from the same seed produced the same post-rollover `stateHash` (`8aad65bb...`), so rollover is deterministic.

## Source-verified

- `advancePhase` validates year/day/tick and rolls day 365 night into `yearIndex + 1, day 1, morning` (`clock.ts:99-131`).
- `runTick` advances the clock first and passes the pre-advance clock to systems as `completedClock`, so the Night close prices day 365, not day 1 of the next year (`tick.ts#runTick`; documented in `lat.md/simulation.md#Tick ordering`).
- Property tax is year-stamped: `applyPropertyTax` accrues only when `clock.day === 1` and `finance.propertyTaxAccrualYearIndex !== clock.yearIndex` (`property-tax.ts:35-72`). Runtime-probed: after the day-1 Night close in year 2 the stamp was `1` and cash dropped by the annual liability; the day-2 Night close did not accrue it again.
- `climateRegimeForYear` draws on `uniform(seed,'weather',yearIndex,'climate-regime',0)` and validates a non-negative safe year index (`weather.ts:1025-1035`), so the regime can change per year.

## Weather year addressing - weak continuity

`dailyWeather` is a pure function of `(seed, day, regime)`: its stochastic components use `uniform(seed,'weather',day,...)` with no year component (`weather.ts:433-435, 462, 478, 482, 540`; convective cells `389-394`). `weatherYear(seed)` just maps days 1..365 (`weather.ts:1698-1705`), and `weatherYearFor` pins the regime year to `climate.regime.startedYearIndex` for every day it emits (`weather.ts:1707-1727`).

Consequence: for one seed, the base temperature/precipitation/humidity path of year 2 repeats year 1; only regime-driven shifts (and state-dependent effects) differ. This does not corrupt continuity - the year boundary is still exact - but it weakens the multi-year realism the prompt targets and makes it impossible to distinguish seasonal luck from regime effects in a 2-3 year comparison. Reported as a Low finding in [findings-and-fixes.md](findings-and-fixes.md).

## Verdict

Rollover arithmetic: **guarded** (runtime-probed). Weather-year variation: **weak** (source-verified).
