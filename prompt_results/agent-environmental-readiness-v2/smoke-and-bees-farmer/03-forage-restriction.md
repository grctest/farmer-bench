# 03 — Forage restriction

## Scope

Does a smoke work-window flag reduce bee flight or `forageIndex` in the
simulation?

## What the design says

- `lat.md/livestock.md#Apiary` — colonies forage under weather and placement
  constraints; the apiary observation projects `forageIndex`.
- `lat.md/weather.md#Work windows` — the cached smoke index is the work-window
  signal.
- `lat.md/enterprise-economics.md` — `forageIndex` is a product of bloom
  temperature, wind, rain, frost and smoke factors; `settlementForageIndex` is
  the one flight factor shared by the apiary tick and every readout.

## What the code does (source-verified)

- `src/farmbench/engine/apiary-quality.ts#SMOKE_FORAGE_ONSET_INDEX` is 35;
  `smokeForageFactor(smokeIndex)` returns 1 at or below 35, then falls linearly
  to 0 at 100.
- `src/farmbench/engine/apiary-quality.ts#forageGateFactors` multiplies smoke
  with temperature, wind, rain, frost, bloom and drought; `forageIndex` returns
  the 0–1 product (0 when driving rain grounds flight).
- `settlementForageIndex({ weather, smokeIndex, droughtActive, droughtSeverity })`
  builds the same index with no fabricated weather and is used by:
  - `src/farmbench/engine/bees.ts#createApiarySystem` — passes the cached
    work-window `smokeIndex` (or 80 when a `wildfire_smoke` event is active and
    no seam exists) into `forageWeather` for `updateColony`;
  - `src/farmbench/engine/apiary-quality.ts#forageReadoutFor` and
    `#apiaryObservationProjection`;
  - `src/farmbench/engine/observe-views.ts#projectApiaryBlocks`.
- `src/farmbench/engine/bees.ts#updateColony` scales daily nectar gain by
  `update.forageWeather`, so the smoke factor directly moves
  `colony.honeyKg`.
- `src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage`
  also debits colony health above the taint onset:
  `health -= (smokeIndex - onset) * 0.01 / 4` per tick.
- `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor`
  does **not** accept or read smoke or drought — in-field pollination uses
  `forageWeatherFactor` (precip/temperature/wind only).

## Runtime probes (seed `1`)

- `settlementForageIndex` on a 24/12 °C, 2 m/s, dry day:
  | smokeIndex | 0 | 34 | 35 | 55 | 70 | 80 | 100 |
  |---|---|---|---|---|---|---|---|
  | `forageIndex` | 1 | 1 | 1 | 0.692 | 0.462 | 0.308 | 0 |
- One apiary day (day 150, 1 hive, 20,000 bees) with the cached smoke index
  forced:
  | smoke | honey gained | `smokeTaintPct` after day | health after |
  |---|---|---|---|
  | 0 | 0.0301 kg | 0 | 100 |
  | 40 | 0.0278 kg | 0 | 100 |
  | 55 | 0.0208 kg | 0 | 100 |
  | 60 | 0.0186 kg | 0.4 | 99.99 |
  | 80 | 0.0093 kg | 2.4 | 99.94 |
  | 100 | 0 kg | 4.0 | 99.89 |
- Full-year comparison (days 1–365, 1 hive, same seed): peak honey 3.87 kg
  under live work-window smoke vs 6.03 kg under clean air (healthy-day gain
  reduced ~35%). Year-end population 4,811 vs 5,637.
- Foraging at index 100 produced zero honey in the day probe, matching
  `smokeForageFactor(100) = 0`.

## What is working

- The smoke flag genuinely reduces flight (`forageIndex`), nectar gain and
  colony health. The index is exposed in `get_observation` as
  `apiary[].forageIndex` and `apiary[].forageGates.smoke`, and in
  `get_apiary_quality` as `forageIndex`, and through `manage_bees
  action=forage_report` (`smokeIndex` in the payload).
- Settlement and readouts share `settlementForageIndex`, so the displayed index
  matches the number the tick uses.

## Findings

### F-01 [Medium] In-field pollination ignores smoke and drought

`src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor`
prices only `forageWeatherFactor(precip, tMin/tMax, wind)`. Neither the smoke
index nor drought severity reaches pollination, so a smoke-restricted day can
shut down honey foraging (index 0) while the flowering crop is credited full
pollination service. The design docs (`lat.md/weather.md#Field weather`) say
`canonicalPollinationFactor` shares `forageWeatherFactor` with the apiary —
which is true for weather but omits smoke/drought by construction.

**Fix:** add `smokeIndex?` and `droughtSeverity?` to the input of
`canonicalPollinationFactor` and pass them from the two call sites in
`src/farmbench/engine/agronomy.ts` (flowering tick and harvest completion) and,
where available, from `src/farmbench/engine/bees.ts`;
compute flight as `settlementForageIndex` with `blooming: true` (keeping the
crop bloom term separate) instead of `forageWeatherFactor`.

### F-02 [Low] `get_apiary_quality` publishes the index but not the gate breakdown

`get_observation` publishes `forageGates` (including `smoke`), but
`get_apiary_quality` only publishes `forageIndex`. An agent asking "why is
forage low at my hives?" has to call a different tool and diff fields.

**Fix:** include `projection.forageGates` (and `flyable` /
`groundedReason`) in `apiaryQuality` in
`src/farmbench/tools/registry/foundation.ts`.

## Status

- Evidence classes: `doc-derived`, `source-verified`, `runtime-probed`
- Outcome: **live and consequential** for honey foraging and colony health;
  **broken** for in-field pollination, which ignores smoke (and drought).
