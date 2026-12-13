# Stage 2 - Weather humidity: does humidity actually vary with daily weather?

## What works (source-verified)

- `relativeHumidityForDay(seed, day, weather)` is a deterministic model from the day's tMin/tMax
  and precipitation plus a seeded anomaly on the dedicated `humidity` RNG coordinate, bounded to
  30-98% and rounded to 0.1
  (`src/farmbench/engine/weather.ts#relativeHumidityForDay`).
- It is derived from real weather inputs: a larger diurnal range lowers humidity, a warmer mean
  lowers it, a wet day adds 12 points, and the seeded anomaly adds variation. The separate RNG
  coordinate keeps temperature and precipitation draws bit-identical.
- It is validated (`validateRelativeHumidityPct`) and consumed by the daily weather record and by
  storage/aeration air (`storageAirForDay`).

## What is broken or missing

- The model is marked provisional ("Provisional diurnal model pending M13-10 review") and is a
  linear heuristic, not a psychrometric derivation from dew point or vapour pressure.
- It is a daily mean only; the aeration decision cannot distinguish a humid night from a dry
  afternoon.
- No calibration evidence (band test or station comparison) is attached.

## How to fix

1. Derive RH from dew point / vapour pressure quantities already available in the weather record,
   or calibrate this model against the Ames anchor.
2. Expose an hourly or morning/evening split so aeration timing matters.
3. Publish the basis string alongside the value.
