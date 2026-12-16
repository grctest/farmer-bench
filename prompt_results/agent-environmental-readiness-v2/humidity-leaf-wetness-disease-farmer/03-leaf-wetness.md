# Stage 3 - Leaf wetness

## What works (source-verified)

- `src/farmbench/engine/pests.ts#leafWetnessHours({precipMm, tMinC, tMaxC, humidityPct})`
  takes the greater of rain hours (`min(24, precip * 2.5)`) and dew hours
  (`min(10, max(0, 12 - tMinC) * humidity * 1.5)`), capped at 24 and floored at
  zero. It is continuous in rain, temperature and humidity - not a constant.
- It is consumed by `src/farmbench/engine/crop-zones.ts#cropWeatherStress`
  (`leafWetnessHoursValue`) and feeds `diseaseInfectionPressure` in the live
  agronomy tick.
- Greenhouse wetness is separate and mode-aware (stage 6).

## Gaps for an agent

- The dew model has no wind or cloud term: a windy, clear night dries the canopy
  but the helper still credits dew hours from tMin and humidity alone (Low).
- Leaf wetness is computed per day, not per phase, while the agronomy tick is
  per phase - the same daily value is reused four times (Low).

## Verdict

**Exposed and functional**: wetness accumulates from real humidity and rain.
