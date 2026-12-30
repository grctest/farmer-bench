# 02 — Window computation

## Scope

Is the work window a real consolidated verdict per day from weather flags rather
than a static label?

## Source verification (`source-verified`)

`src/farmbench/engine/work-windows.ts#workWindowForDay` derives one day from
`seed`, `yearIndex`, `day`:

- coordinate: `rngPhaseCoordinate(yearIndex, 'work-window', 'day', String(day))`.
- smoke: `uniform(seed, 'weather.ops', day, coordinate, 0)` scaled to `0–100`
  via `Math.round(smoke * 100)`; closed at
  `SMOKE_RESTRICT_INDEX = 55`, marginal from 35.
- lightning: `bernoulli(LIGHTNING_BASE_PROBABILITY * (day 120–260 ? 2 : 0.4))`
  on the isolated `weather.ops/bernoulli` stream
  (`src/farmbench/core/rng.ts#bernoulli`), `LIGHTNING_BASE_PROBABILITY = 0.06`,
  adding `restartDelayHours: 2` when true.
- `src/farmbench/engine/work-windows.ts#advanceWorkWindowNight` caches the
  upcoming day (day+1, rolling to next year day 1).
- `src/farmbench/engine/work-windows.ts#assessWorkWindow` combines the cached
  smoke/lightning plus trafficability into `spray`, `harvest` and `outdoor`
  verdicts with canonical codes `LIGHTNING_WINDOW`, `SMOKE_RESTRICTED`,
  `TRAFFICABILITY` or `OK`. Lightning takes precedence in every branch.
- `lat.md/weather.md` (Work windows) documents these constants and the
  day+1 caching.

## Runtime probe (`runtime-probed`)

`workWindowForDay` is deterministic (identical on repeat) and varies by
`yearIndex` (`tests/unit/engine/work-windows.test.ts` pins both). Fixed seed `1`:

| Window | open | marginal | closed | lightning | longest closed run |
|---|---|---|---|---|---|
| year 0, days 1–365 | 114 | 69 | 182 (49.9%) | 24 | 5 |
| year 1, days 1–365 | 114 | 65 | 186 (51.0%) | 24 | 9 |
| spring planting 90–140 | 13 | 13 | 25 | 1 | 4 |
| spray season 120–230 | 30 | 24 | 57 | 16 | 5 |
| harvest 230–320 | 29 | 15 | 47 | 5 | 5 |

Sample days (seed 1, year 0): day 1 `smoke=42` (marginal), day 2 `smoke=1`
(open), day 3 `smoke=58` (closed), day 9 `smoke=100`, day 43
`smoke=52, lightning=true`, day 145 `smoke=17, lightning=true` (lightning-only
closure), day 136 `smoke=69, lightning=true`.

The three-day `weather.workWindowForecast` from `get_observation` matched the
truth on seed 1: day 3 `SMOKE_RESTRICTED` (58), day 4 `SMOKE_RESTRICTED` (61),
day 5 `OK` (28).

## What works

- The window is a computed per-day verdict from seeded weather flags, not a
  static label.
- Smoke and lightning streams are isolated (`weather.ops` and
  `weather.ops/bernoulli`), so the two hazards are independent and reproducible.
- The assessment composes smoke, lightning and trafficability into one
  consolidated verdict; the enabling tool is published per verdict.
- The forecast row re-derives three future days from the same seeded draw.

## What is broken or missing

1. **Uniform smoke draw makes closures the norm (Medium).** `workWindowForDay`
   draws the smoke index uniformly over `0–100` with no seasonality and no tie
   to the `wildfire_smoke` event catalog (`events.json` wildfire smoke is
   ~12%/year). Result: ~50% of all days are smoke-closed for seed 1 (182/365),
   and 47/91 harvest-season days.
2. **Active wildfire events do not enter the consolidated verdict on reads
   (High).** `assessWorkWindow` only applies `WILDFIRE_SMOKE_WORK_INDEX` when
   callers pass `activeEvents` + `completedTick`. `projectWeatherView`,
   `get_spray_stop_status`, `get_field_microclimate` and the
   `manage_work_windows` read omit those options. A live `wildfire_smoke` event
   therefore yields an observation verdict of `open` while `spray_field` refuses
   with `SMOKE_RESTRICTED` (`reasons: ["smoke:80"]`). Also
   `advanceWorkWindowNight` carries `previous.smokeIndex` rather than forcing
   the constant 80.
3. **`workWindowForecast` ignores active events (Low).** It is computed from
   `workWindowForDay` alone, so it under-reports closures during a smoke event.
4. **Read/write trafficability mismatch (High).** `assessWorkWindow`'s positional
   `trafficable` parameter feeds harvest/outdoor but not spray
   (`resolvedOptions.sprayTrafficable ?? true`), so field-scoped spray reads
   report open on an untrafficable field while `spray_field` refuses.

## How to fix it

- Thread `activeEvents: state.events` and `completedTick: state.clock.ticks`
  through `projectWeatherView` and the field-scoped observability tools (or make
  `assessWorkWindow` read `state.events`/`state.clock` when no options are
  supplied).
- In `src/farmbench/engine/work-windows.ts#advanceWorkWindowNight` set
  `Math.max(today.smokeIndex, WILDFIRE_SMOKE_WORK_INDEX)` when the event is
  active.
- Calibrate the smoke draw: model a seasonal/wildfire-risk probability with a
  calibrated closure rate (e.g. a β-variate or seasonal threshold) rather than
  `uniform * 100`, keeping the `weather.ops` stream for determinism.
- Fix `assessWorkWindow` so `sprayTrafficable` defaults to the positional
  `trafficable` (see findings F3).

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: **working core computation; high read/event parity bug and an
  uncalibrated smoke draw**

