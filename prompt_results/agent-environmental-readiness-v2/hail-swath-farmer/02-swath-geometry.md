# Stage 2 - Swath geometry

## What works (source-verified)

- `src/farmbench/engine/spatial/weather-field.ts#hailSwathForDay(seed, fieldId, day, hailProbability, windDirectionDeg, locationM)`
  is a real seeded geometry: one roll on the `weather` stream decides whether a
  swath exists; the centre is a seeded offset clamped to `[0,1]` in swath
  coordinates; the band is oriented by wind direction; and the returned
  `SwathGeometry` carries `centreU`, `halfWidthU`, `peak` and `active`.
- `src/farmbench/engine/weather.ts#hailSwathIntensity` does the same for the
  agronomy path: a seeded band offset up to +-3,000 m perpendicular to storm
  motion and +-10,000 m along it, a default 600 m width (minimum 50 m), 0
  outside the band, and 0-1 inside.
- Wind direction comes from the daily weather record, so the swath really
  depends on the day's wind.

## Gaps for an agent

- Geometry is invisible: no tool returns the band centre, width or a field's
  perpendicular distance. Fix: publish them in the field readout on hail days.
- **Microclimate location is a free swath input.**
  `hailSwathForDay` places the band using `locationM ?? centroid`, clamped to
  +-0.25 of 10 km around the id-derived centroid; `setFieldMicroclimate`
  (`src/farmbench/tools/registry/quotes.ts`) writes `locationM` at no cost. An
  agent can therefore shift a field's effective swath position for free
  (Medium - the prompt's caveat).

## Verdict

**Reachable and functional**, with a caller-controlled geometry input.
