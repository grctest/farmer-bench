# Stage 2 - Window computation

Is the window a real consolidated verdict per day from weather flags, rather
than a static label?

## What works

- `workWindowForDay` derives one day's flags from the isolated `weather.ops`
  stream with a year/day phase coordinate
  (`src/farmbench/engine/work-windows.ts:94-121`). It is seeded and
  deterministic, not a constant.
- `assessWorkWindow` combines smoke status (`open` < 35, `marginal` 35-54,
  `closed` >= 55), lightning and trafficability into separate `spray`,
  `harvest` and `outdoor` verdicts with canonical codes
  `LIGHTNING_WINDOW` / `SMOKE_RESTRICTED` / `TRAFFICABILITY` / `OK`
  (`src/farmbench/engine/work-windows.ts:189-297`).
- Marginal smoke is surfaced as a distinct status rather than collapsed to
  open/closed.

## What is broken or missing

- The flags are computed from `weather.ops` alone and ignore the day's actual
  weather. `workWindowForDay` never reads `dailyWeather`, so a clear calm day
  can be smoke-closed or lightning-open while a storm day is open. Lightning is
  a pure Bernoulli on the calendar day, not conditioned on convective
  intensity (`convectiveCellIntensity` exists on `DailyWeather` but is unused
  here) (`src/farmbench/engine/work-windows.ts:99-120`).
- Smoke is a uniform draw over 0-100, so the threshold at 55 is exceeded on
  about 45% of days in every season. That is not a consolidated *weather*
  verdict; it is a random label with a weather-ish name.

## Fix

- Drive smoke from the event/seasonal smoke model (see stage 3) and gate
  lightning on the day's convective intensity or precipitation rather than a
  flat calendar Bernoulli.
- Keep `assessWorkWindow`'s verdict shape; only the driver inputs need to
  change.
