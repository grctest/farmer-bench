# Stage 2 — Swath geometry

Does a hail day produce a directional swath whose path depends on wind rather
than hitting every field equally?

## What works

- `hailSwathIntensity` (`weather.ts:1519`) builds a seeded band: a perpendicular
  offset (±3,000 m), an along-track offset (±10,000 m), a default 600 m width
  (min 50 m), rotated by `windDirectionDeg`. Fields whose perpendicular distance
  exceeds `width/2` return 0, so location genuinely matters.
- The grid path `hailSwathForDay` (`spatial/weather-field.ts:129`) likewise
  seeds a cross-field band (`centreU`, `halfWidthU`, `peak`) using wind
  direction (`0.25 * Math.cos(direction) * (seededCentre - 0.5)`) so neighbouring
  cells correlate rather than speckle.

## What is broken or missing for an AI agent

- **Two independent swath implementations.** `weather.ts#hailSwathIntensity`
  (used by agronomy for stand damage) and `spatial/weather-field.ts#hailSwathForDay`
  (used by the grid tick and `cellWeatherInputs`) use different geometry:
  metres/perpendicular-band versus normalised column fractions. Nothing asserts
  they agree, so the grid's visual/spatial hail and the agronomic hail can
  disagree for the same field/day.
- **Grid swath probability is binary.** `grid-tick.ts:628-635` passes
  `input.hailActive ? 1 : 0` as `hailProbability`, so on a hail day
  `roll < 1` always holds and every field gets an `active` swath; on a non-hail
  day none does. The per-field/day draw (salt 40) documented at
  `weather-field.ts:124-128` never actually discriminates fields.
- **Dead code in the band test.** `weather.ts:1553-1554`:
  `if (perpendicular > width / 2) return 0;` followed by
  `if (perpendicular > width) return 0;` — the second is unreachable.

## Fix

1. Make agronomy consume the same `hailSwathForDay` geometry (or extract one shared pure function) so grid and stand hail cannot diverge.
2. Pass the real per-field hail probability (or a severity-scaled value) rather
   than `1`, so the salt-40 draw discriminates fields as documented.
3. Delete the unreachable line at `weather.ts:1554`.
