# Stage 2 - Humidity signal

Does the daily record carry a real relative humidity distinct from a neutral
default that drives wetness?

## What works

- `relativeHumidityForDay` is a deterministic function of the day's tMin,
  tMax and precipitation plus a seeded anomaly on its own `humidity`
  coordinate (`src/farmbench/engine/weather.ts:467-498`). It is not a constant.
- It is stored on `DailyWeather` at generation
  (`weather.ts:443-447`) and validated to 0-100 (`:500-509`).
- Consumers tolerate legacy days through `NEUTRAL_RELATIVE_HUMIDITY_PCT = 65`
  (`weather.ts:94`), used by `pests.ts:798`, `crop-zones.ts:1625` and
  `observe-views.ts:1727`.

## What is broken or missing

- The model is explicitly provisional: `78 - diurnalRange*1.2 -
  max(0, meanC-20)*1.5 + (rain ? 12 : 0) + anomaly`, clamped to **30..98**
  (`weather.ts:488-497`). The floor of 30 means humidity can never be low
  enough to suppress dew, and the formula ignores wind, which is a major
  driver of drying.
- Because `leafWetnessHours` uses humidity only in the dew term
  (`pests.ts:798-800`), a humidity change of a few points barely moves
  wetness; the "humidity -> disease" edge is much weaker than the wetness
  label suggests.

## Fix

- Include wind and vapour-pressure deficit in the humidity model, and lower
  the clamp floor so dry days are representable.
- Weight humidity directly into the wetness hours (see stage 3).
