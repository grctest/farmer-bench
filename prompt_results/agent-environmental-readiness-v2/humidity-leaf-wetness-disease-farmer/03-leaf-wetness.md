# Stage 3 - Leaf wetness

**Contract:** do humidity and rain actually accumulate leaf-wetness hours rather than a constant?

**Result:** yes. Leaf wetness is a deterministic per-day function of rain, minimum temperature and
humidity, bounded 0..24. It is not a running accumulator: each tick recomputes the day's value, and
the persisted stand value only updates when the derived infection pressure is above zero. No runtime
probe was run.

## Source chain

- `leafWetnessHours` (`src/farmbench/engine/pests.ts`, `pests.ts:777-802`):
  - `rainHours = min(24, precipMm * 2.5)` (`pests.ts:797`);
  - `humidity = (humidityPct ?? NEUTRAL_RELATIVE_HUMIDITY_PCT) / 100` (`pests.ts:798`);
  - `dewGap = max(0, 12 - tMinC)`, `dewHours = min(10, dewGap * humidity * 1.5)` (`pests.ts:799-800`);
  - returns `max(0, min(24, max(rainHours, dewHours)))` (`pests.ts:801`).
  Inputs are validated (negative rain, non-finite temperatures, humidity outside 0..100 throw).
- Field consumption: `cropWeatherStress` (`src/farmbench/engine/crop-zones.ts:1861-1972`) calls it
  with the field's local weather and `relativeHumidityPct ?? NEUTRAL_RELATIVE_HUMIDITY_PCT`
  (`crop-zones.ts:1916-1925`).
- Other consumers: `pestWeatherGrowthFactor` (`pests.ts:832-863`), `pestDailyGrowth`
  (`pests.ts:1062-1099`), `pestForecastAlerts` (`observe-alerts.ts:2041-2048`), and
  `pestEpidemiologyAdvice` (`src/farmbench/tools/registry/field-work-advisory.ts:145-152`).

## What works

- Wetness responds to all three drivers: a 10 mm rain day reaches 24 h; a cold humid night adds dew; a
  warm dry night gives 0 h. It is not a constant.
- It is bounded and validated, and it is reused by settlement (`crop-zones`), advisory
  (`field-work-advisory`) and forecast alert paths, so the same formula is quoted everywhere.
- It feeds the disease pressure model, the sclerotinia pressure, canola/dry-bean shatter proxies and
  the `wetNights` harvest terms (`crop-zone-commit.ts:459`, `crop-completion-harvest.ts:1125`).

## What is weak or missing

1. **HL-05 - latched persistence.** The agronomy tick writes `leafWetnessHours` only when
   `infectionPressure > 0` (`src/farmbench/engine/agronomy.ts:1934-1936`):
   `...(infectionPressure > 0 ? { infectionPressure, leafWetnessHours: leafWetnessHoursValue } : {})`.
   `withStandTelemetry` (`crop-zones.ts:1817-1828`) patches only defined keys, so a dry spell that
   drives pressure to exactly 0 leaves the last wet-day hours and pressure on the stand. The field
   is documented as the "latest" pressure (`phenology.ts:213-216`). Downstream readers then see stale
   values: `get_field_status` (`observability.ts:687-688`), the infection alert
   (`observe-alerts.ts:1275-1283`), `scoutingTruth` (`scouting.ts:74-83`), the scout's treatment
   decision (`field-work-advisory.ts:164-172`) and harvest disease pricing
   (`crop-completion-harvest.ts:948-1028`).
2. **No drying term.** Wetness is `max(rain, dew)` with no wind/solar/vapour-pressure-deficit drying
   (`pests.ts:797-801`). A windy sunny day after rain keeps the full rain-derived hours.
3. **Daily granularity.** There is no hourly wetness curve, so "hours" is a heuristic rather than an
   integration over the day.
4. **Humidity only matters on cool nights.** When `tMinC >= 12`, `dewGap` is 0 and humidity has no
   effect on wetness (`pests.ts:799-800`); on warm humid days the humidity signal is discarded.
5. **Proxy reuse.** `wetNights: Math.round((stand.leafWetnessHours ?? 0) / 12)`
   (`crop-zone-commit.ts:459`, `crop-completion-harvest.ts:1125`) treats hours as multiples of a
   12-hour night.

## Fix

- HL-05: always write the pair, including zero:
  `{ infectionPressure, leafWetnessHours: leafWetnessHoursValue }` (drop the `> 0` guard), or
  explicitly clear the two fields when the value returns to 0. Keep `withStandTelemetry`'s
  defined-only contract unchanged for other keys.
- Add a drying term to `leafWetnessHours` (for example reduce dew/rain hours by a wind and
  temperature-deficit factor) and publish it as part of the formula.
- Document that warm humid nights carry no dew credit, or add a humidity-driven leaf-surface term
  independent of `tMinC`.

## Regression scenarios

- **Positive:** a dry, warm, windy day following a wet day yields `leafWetnessHours` near 0 and a
  stand readout of 0, not the previous wet value.
- **Negative:** the same weather inputs reproduce today's function exactly (bit-identical hours) when
  no drying term is enabled; a seeded replay of a wet day still yields 24 h at 10 mm rain.
