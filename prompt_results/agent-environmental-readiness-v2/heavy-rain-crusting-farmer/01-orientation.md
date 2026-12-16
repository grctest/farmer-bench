# Stage 1 - Orientation

What the agent must be able to see before planting into a rain-prone window:
recent rain, soil temperature, soil water/trafficability and a forecast.

## What works (source-verified)

- `get_field_status` (`src/farmbench/tools/registry/observability.ts#getFieldStatus`)
  publishes the field record: soil texture, moisture, temperature, crop stand and
  the persisted `rainMmLast24h` accumulator written on the Night agronomy pass
  (`src/farmbench/engine/agronomy.ts#createAgronomySystem`,
  `nextFieldRainAccumulator` at line 1565).
- Trafficability is derived from the same soil state by
  `src/farmbench/engine/soil.ts#soilTrafficabilityReason` (`frozen` below 2 C,
  `saturated` at the field-capacity/WFPS threshold, else `trafficable`), and
  `isTrafficable` is a thin wrapper. The observation carries the per-field flag.
- Forecasts are bounded, seeded views: `src/farmbench/engine/weather.ts#forecastWeather`
  requires a horizon of 0-7 days and perturbs truth with
  `forecastErrorScale = 0.05 + 0.12 * horizonDays`; uncertainty bands come from
  `forecastInterval` / `forecastWeatherWithConfidence` and are published as
  p10/p50/p90 by `src/farmbench/engine/observe-alerts.ts#publishedForecastBand`.
- `get_climate` (`src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`)
  reads the active climate regime and its bounded history.

## Gaps for an agent

- `rainMmLast24h` is only written on the Night pass; during morning/afternoon the
  field record can lag today's rain. The crust accumulator compensates by
  decaying the persisted value (`crop-zones.ts#cropWeatherStress` line 1835:
  `prior * 0.875 + dayRainMm / 4` per phase), but that decay is an approximation,
  not a measured 48h total (see findings, Low).
- Trafficability is advisory in orientation: the agent sees it, but nothing in
  the readout tells it which deterministic post-rain day the field reopens.
  `src/farmbench/engine/tile-drainage.ts#drainageTrafficabilityGain` is the real
  driver when tile exists, and it is not projected beside the flag.

## Verdict

Orientation is **exposed and functional**. It is incomplete on fresh-rain
precision, not broken.
