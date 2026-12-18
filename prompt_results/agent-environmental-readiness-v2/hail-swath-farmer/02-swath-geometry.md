# Stage 2 - Swath geometry

Evidence: **source-verified** from current `src/`. No runtime probe was run.

## What works (source-verified)

- `src/farmbench/engine/weather.ts#hailSwathIntensity` (~1576-1625) is the
  farm-plane swath used by agronomy:
  - one seeded perpendicular offset (`±3,000 m`) and along-track offset
    (`±10,000 m`) per day on the `weather` stream (salts 0/1), independent of
    field id;
  - a 600 m default band width (minimum 50 m);
  - the field's `locationM` (or the id-derived centroid) is projected on the
    normal of the day's wind direction, so wind direction really rotates the
    band relative to fields;
  - 0 outside the band, `(0.5 + 0.5*bandStrength) * (0.6 + 0.4*core)` inside.
- `src/farmbench/engine/spatial/weather-field.ts#hailSwathForDay` (~147-193)
  returns `SwathGeometry { centreU, halfWidthU, peak, active }` used by the
  per-cell grid kernel (`grid-tick.ts` ~940-947) and by the advisory
  `standardCellWeatherFor` (~372-467). It is seeded per field/day and responds
  to wind direction.
- Wind direction comes from the day's `DailyWeather.windDirectionDeg` in both
  paths (`agronomy.ts` ~1779; `grid-tick.ts` ~1674).
- Field position is stable and seeded (`fieldLocationFromId`, `weather.ts`
  ~1556-1568), so different fields project to different band distances.

## Gaps for an agent

- **The two authorities disagree on what a swath is** (M1).
  `hailSwathForDay` keys every draw on `grid/${fieldId}/swath`, so each field
  gets its own independent band; wind only shifts the centre by
  `0.25*cos(direction)*(seededCentre-0.5)` (≤ ±0.125 of field width). The grid
  therefore hails every field on a hail day, while the agronomy path hails only
  the fields near the shared band. Tests pin the per-field divergence
  (`tests/unit/engine/weather.test.ts` ~516-533).
- **Geometry is not published** (M3): `SwathGeometry` is returned only inside
  the engine; no tool exposes centre/half-width/peak or distance.
- **Microclimate location is a free swath input** (M2): `hailSwathForDay` places
  the band using `locationM ?? centroid` clamped to ±0.25 of 10 km, and
  `hailSwathIntensity` uses `locationM` directly; `set_field_microclimate`
  (`quotes.ts` ~1001-1093) writes both `locationM` and `hailRiskMultiplier`
  (0-3) at no cost.
- **The decisive constants are uncalibrated** (M4): the agronomy width/offsets
  and blend, `HAIL_EVENT_INTENSITY`, the background share and the kill
  threshold have no `CALIBRATION_BANDS` entry; only the grid constants
  `realism-hail-swath-*` are registered (`validity/calibration.ts` ~821-870,
  `catalog/data/realism/calibration.json` ~91-99).

## Verdict

**Reachable and functional**, but split: the stand path has a genuine
wind-driven farm-plane swath; the grid path is a per-field band that ignores
location. Neither geometry is legible to the agent, and the location input is
caller-controlled.
