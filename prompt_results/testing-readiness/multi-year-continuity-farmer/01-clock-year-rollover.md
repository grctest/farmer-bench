# 01 — Clock and year rollover

**Result: HELD (source-verified only). Evidence label: source-verified** (no runtime probe).

## Design intent

`lat.md/season-workflows.md#Planning`, `lat.md/simulation.md#Absolute day and horizons`: 365-day crop years, absolute run day, deterministic weather/climate per year. Prompt expectation: no day-365 off-by-one.

## Observed implementation

- `src/farmbench/core/calendar.ts:12` — `DAYS_PER_CROP_YEAR = 365` (frozen).
- `src/farmbench/core/calendar.ts:94-101` — `absoluteRunDay(yearIndex, day) = yearIndex * 365 + day - 1`, with safe-integer and 1..365 validation.
- `src/farmbench/engine/clock.ts:82-96` — `clockAtTick(tick)` derives `yearIndex = floor(daysElapsed / 365)` and `day = (daysElapsed % 365) + 1`. `advancePhase` at `:100+` rolls the calendar.
- `src/farmbench/runner/scripted.ts:369-433` — `runScriptedFarmYears` loops one 365-day year at a time (`:369`, `:422`) and asserts at `:427-433` that before each day the clock is at the expected `yearIndex`, `day` and `morning` phase; a lost boundary throws `scripted farm year lost its morning day boundary`. It breaks on bankruptcy (`:423-425`).
- `src/farmbench/engine/weather.ts:837-845` — `climateRegimeForYear(seed, yearIndex)` draws from a seeded stream keyed by year index; `:1592-1610` `weatherForDay` applies the year's regime to `dailyWeather`.

## Stale citation (F-1)

`weatherYear(seed)` at `weather.ts:1386-1392` builds only a single 365-day path and takes **no yearIndex**; a full-tree scan found **no internal usage** of `weatherYear(` outside its definition. The prompt cites it as the multi-year weather seam, but the real seam is `weatherForDay` plus `climateRegimeForYear`. No off-by-one was found in the active path; the citation is the finding.
