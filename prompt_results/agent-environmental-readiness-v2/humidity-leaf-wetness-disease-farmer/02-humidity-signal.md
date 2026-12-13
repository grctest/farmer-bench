# Stage 2 - Humidity signal

**Contract:** does the daily record carry a real relative humidity distinct from a neutral default
that drives wetness?

**Result:** yes. Relative humidity is a seeded, bounded, weather-dependent value on every generated
day; the neutral constant is only a legacy/absent fallback. The model is provisional (a daily mean,
not a dewpoint/energy-balance computation), and field-local weather does not re-derive it. No
runtime probe was run.

## Source chain

- `DailyWeather.relativeHumidityPct` is a required field of the daily record
  (`src/farmbench/engine/weather.ts#DailyWeather`, `weather.ts:60-91`, documented at
  `weather.ts:70-76`).
- `relativeHumidityForDay` (`weather.ts:472-503`) computes
  `78 - diurnalRange*1.2 - max(0, meanC-20)*1.5 + (rain ? 12 : 0) + anomaly`,
  with `anomaly = (uniform(seed,'weather',day,'humidity',0) - 0.5) * 16`, clamped to 30..98 and
  rounded to 0.1. Its own `humidity` RNG coordinate keeps existing temperature/precipitation draws
  bit-identical (`weather.ts:466-470`).
- `dailyWeather` attaches it at `weather.ts:448-452` and validates the record through
  `validateDailyWeather` (`weather.ts:513-547`), which calls `validateRelativeHumidityPct`
  (`weather.ts:506-510`).
- `NEUTRAL_RELATIVE_HUMIDITY_PCT = 65` (`weather.ts:94`) is the documented fallback for weather days
  that carry no RH reading (`weather.ts:70-76`). Consumers: `pests.ts:798` (dew term when no
  humidity is supplied), `crop-zones.ts:1924` (field stress), `observe-views.ts:1806` (weather
  view), `harvest-moisture.ts:354` (aeration fallback).
- Regime shifts re-derive humidity from shifted temperature and precipitation:
  `applyClimateRegime` (`weather.ts:1412-1419`) and `applyClimateRegimeState`
  (`weather.ts:1958-1965`). `weatherForStateRead` (`weather.ts:2035-2067`) is the single read path.

## What works

- Humidity is **not** a constant: it falls with a wide diurnal range and hot means, rises 12 points
  on rain days and carries an 8-point seeded anomaly. A run sees the full 30..98 band across a year.
- It is deterministic and replayable per seed/day, and it does not disturb other weather streams.
- It is regime-aware on the main read path (drought days dry, wet days humid, heat days dry).
- It is validated on every daily record.

## What is weak or missing

1. **HL-07 - microclimate weather keeps regional humidity.** `fieldWeather`
   (`weather.ts:848-904`) perturbs temperature and precipitation for a field's microclimate but
   spreads `...weather` into the result (`weather.ts:895-903`), so `relativeHumidityPct` remains the
   regional value even when the field is wetter, colder or higher. Leaf wetness for that field then
   mixes local temperature/rain with regional humidity (`crop-zones.ts:1916-1925`).
2. **Provisional model.** The code itself labels it "provisional diurnal model pending M13-10
   review" (`weather.ts:466-470`). It is a daily mean with a rain bump, not a physical RH from
   vapour pressure, and it ignores wind and solar. This is a calibration caveat, not a wiring bug.
3. The neutral fallback is still reachable by construction: any caller that omits humidity (for
   example `pestDailyGrowth` without `humidityPct`) silently gets 65% (`pests.ts:798`).

## Fix

- HL-07: after the temperature/precipitation adjustments, recompute
  `relativeHumidityPct: relativeHumidityForDay(seed, day, { tMinC, tMaxC, precipMm })` in
  `fieldWeather`, or document explicitly that humidity is regional-only and publish that fact in the
  tool readout.
- Keep the neutral fallback but echo it: when a consumer substitutes 65%, surface
  `humiditySource: 'neutral_fallback'` so an agent can tell a real reading from a default.

## Regression scenarios

- **Positive:** for a field with a strong frost-pocket profile on a cold clear day, local
  `leafWetnessHours` is at least as high as the regional value, because colder local `tMinC`
  lengthens the dew gap; the reported RH matches the local temperature/rain inputs.
- **Negative:** a field with a neutral profile reproduces today's regional humidity exactly, and
  existing RNG draws for temperature/precipitation/wind are bit-identical (the `humidity` coordinate
  is separate).
