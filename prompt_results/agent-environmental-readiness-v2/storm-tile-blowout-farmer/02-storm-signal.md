# Storm signal

## Scope

`stormTileBlowoutProbability`, `tileBlowoutProbability`; does a storm raise real blowout risk?

## Evidence

- `source-verified`
- `runtime-probed` (seed 5 storm nights; seed 1/5/10 weather calendar; pure engine table)

## Source chain

- `src/farmbench/engine/tile-drainage.ts#tileBlowoutProbability` (line 556): base
  probability = `0.01 + rainPush*0.1 + slopePush*0.04 + conditionPenalty*0.2 + agePenalty
  + blockedOutlet*0.08 + controlledRetention*0.08`, capped 0.9. `rainPush` is
  `min(1, rain/120)`, `slopePush` `min(1, slope/15)`, `agePenalty` `min(0.35, years*0.02)`.
- `src/farmbench/engine/tile-drainage.ts#stormTileBlowoutProbability` (line 626):
  returns **0 unless** `isBlowoutStormNight` (line 613) is satisfied — `rain >= 25 mm`
  **or** `wind >= 15 m/s` (`STORM_RAIN_MM = 25`, `STORM_WIND_MS = 15`, lines 610-611).
  On a qualifying night: `stormIntensity = max(min(1, rain/25), min(1, max(0, wind-8)/12))`
  and returns `base * (1 + stormIntensity * 1.4)`, capped 0.95.
- `src/farmbench/engine/agronomy-field-weather.ts#blowoutProbabilityForField` (line 69):
  resolves age (`yearIndex - installYearIndex`), condition, blocked outlet, controlled outlet
  and slope; `storm === true` selects `stormTileBlowoutProbability`, otherwise the base
  `tileBlowoutProbability`.
- Nightly roll: `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`
  (night block ~164-240) computes `blowoutProbabilityForField({ storm: true, windMs, yearIndex })`
  with field-local weather and rolls `uniform(seed, 'weather', yearIndex*365+day,
  'tile-blowout:<fieldId>', 0)`. It skips when `tileBlowout`, `repairPending`, or
  `tileBlowoutCooldownActive`.
- Tools: `get_drainage_status` calls `stormTileBlowoutProbability` with **regional**
  `weatherForRunDay` (infrastructure.ts:1060-1120); `get_drainage_risk` calls
  `blowoutProbabilityForField` **without `storm: true`** (observability.ts:2618-2624).

## Runtime (fixed seed)

Seed 5, field F-001, freshly installed tile (condition 1, slope 3%):

| Storm night | `get_drainage_status` risk | Nightly roll |
|---|---|---|
| day 56 | 0.093 | no blowout |
| day 65 | 0.1376 | no blowout |
| day 72 | 0.1092 | no blowout |
| day 113 | 0.0934 | no blowout |
| day 119 | 0.1074 | no blowout |
| day 137 | 0.1142 | no blowout |
| day 153 | 0.0944 | no blowout |
| day 156 | 0.1066 | no blowout |
| day 165 | 0.1396 | no blowout |
| day 211 | 0.1326 | **blowout** (`drainageCoefficient 12 → 1.1`) |

So a storm **does** raise real blowout risk, and the storm-gated nightly roll fires.

## What is broken or missing

### The storm gate is unreachable on seed 1 (and 3 other seeds)

Full-year weather calendar (regional `weatherForRunDay`):

| Seed | max rain mm | max wind m/s | qualifying storm nights |
|---|---|---|---|
| 1 | 11.0 | 12.5 | **0** |
| 2 | 57.4 | 11.8 | 5 |
| 3 | 40.9 | 12.5 | 1 |
| 4 | 13.3 | 12.5 | **0** |
| 5 | 48.2 | 12.4 | 10 |
| 6 | 39.1 | 12.1 | 6 |
| 7 | 43.2 | 11.4 | 6 |
| 8 | 17.9 | 12.2 | **0** |
| 9 | 14.8 | 12.1 | **0** |
| 10 | 51.4 | 12.1 | 10 |

(Regional `weatherForRunDay`; the field-local `weatherForField` run in
`probes/probe-storm-tile.seed1.out` gives seed 1 maxRain 14.9 / maxWind 12.5 and seed 5
9 local storm nights — same conclusion, and the seed-5 day-211 local probability is 0.144.)

- `STORM_WIND_MS = 15` is **never reached on seeds 1–10** (max 12.5 m/s), so wind-only
  blowouts cannot happen in these seeds.
- Seed 1 has no night with `rain >= 25` (local max 14.9 mm), so
  `stormTileBlowoutProbability` is 0 all year and the canonical seed never exercises the
  lens.
- Seeds that actually fire a blowout in a single first year are 5 (day 211), 6 (day 161)
  and 7 (day 121); seeds 2, 3 and 10 have storms but no first-year hit. Seeds 1, 4, 8, 9
  have no storm night at all.
- Even where storms occur, the expected number of blowouts per field-season is ~0.6–1.1
  (probabilities per storm night 0.09–0.14) and the once-per-season cooldown stops a
  second roll. Repair and blowout will often not appear in a given seed.

### Readout vs nightly roll disagree

- `get_drainage_risk` uses `blowoutProbabilityForField` without `storm: true`. In the
  seed-5 probe, after each storm tick on dry days it reported `blowoutProbability`
  0.018–0.035 while `get_drainage_status` (storm-gated) reported 0.
- `get_drainage_status` uses **regional** weather (`weatherForRunDay`), while the roll
  uses **field-local** `weatherForField`. On day 211 the tool showed 0.1326 and the
  field-local roll probability was 0.144.
- `get_drainage_status` does not pass `yearsSinceInstall`, so a run installed in year 0
  looks as safe in year 5 as in year 0, although `blowoutProbabilityForField` adds
  `min(0.35, years*0.02)`.
- Neither read checks `tileBlowoutCooldownActive`; after a repair in the same year a later
  storm night still shows nonzero odds although the nightly roll will skip.

### Drought suppresses rain but not wind

`settleFieldWeatherAndSoil` passes `rainMm: drought ? 0 : localWeather.precipMm` but still
passes `windMs: localWeather.windMs`, so a windy drought night can still satisfy
`wind >= 15`. Minor / probably intended, but not stated in the docs.

## How to fix

1. Re-calibrate `STORM_RAIN_MM` / `STORM_WIND_MS` in `src/farmbench/engine/tile-drainage.ts:610-611`
   against the generator's annual distribution (e.g. 95th-percentile daily rainfall and the
   actual wind tail, or a per-day climatology percentile). Add an acceptance test that a
   documented reference seed has at least one storm night and one blowout in 365 days
   (e.g. assert seed 5 fires, seed 1 either fires or is re-documented).
2. Add one `nightlyBlowoutRisk(state, field, weather, now)` helper in
   `src/farmbench/engine/agronomy-field-weather.ts` that applies field-local weather, age
   and `tileBlowoutCooldownActive`, and returns 0 when `tileBlowout`. Call it from
   `get_drainage_status` (`infrastructure.ts:1060+`) and `get_drainage_risk`
   (`observability.ts:2618`).
3. Slice the storm gate in `settleFieldWeatherAndSoil` so wind is also suppressed under
   drought (or document the exception).
