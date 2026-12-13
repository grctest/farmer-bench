# Stage 5 — Hail swath

Question: drive `hailSwathForDay`; is the seeded swath a contiguous band that actually reaches physical quality?

## Source evidence

`hailSwathForDay` (`src/farmbench/engine/spatial/weather-field.ts#hailSwathForDay`):

- Draws one roll per `(seed, day, fieldId)` on phase `grid/<fieldId>/swath`, salt 40; returns an inactive swath (`halfWidthU: 0`, `peak: 0`) when the roll exceeds the hail probability.
- Places a centre from a seeded draw (salt 41), a location offset clamped to ±0.25 in field units, a half-width `0.05 + 0.15*u` (salts 42) and peak `0.35 + 0.65*u` (salt 43).
- The band is contiguous by construction: `dist = |columnFraction - centreU| / halfWidthU` and intensity falls linearly to 0 at `dist = 1`.

Consumption: `grid-tick.ts:663-672` computes the swath once per field/day with `hailSwathForDay(seed, fieldId, day, hailActive ? 1 : 0, windDirectionDeg, microclimateLocationM)`; `cellDelta` maps it to `hailSwath01`; `physicalQuality` applies `1 - 0.5*hailSwath01`.

## What is missing

- Hail reaches physical quality only. It does not feed crop loss directly through this path (the separate agronomy hail path and `HAIL_BACKGROUND_INTENSITY_SHARE` handle crop kill, `lat.md/weather.md#Field weather`).
- The swath is not observable to the agent.

## Assessment

The swath is a real contiguous band and it does debit a settled quality channel. Correct as far as source shows; not probed.

Runtime behavior: **not re-probed**.
