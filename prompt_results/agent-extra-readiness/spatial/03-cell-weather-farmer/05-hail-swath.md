# Stage 5 — Hail swath

Question: does `hailSwathForDay` produce a contiguous seeded band that actually reaches physical quality?

## What works

- **source-verified** `hailSwathForDay` (weather-field.ts:147-190) draws a seeded roll against `hailProbability`, then a seeded centre and half-width plus a wind-derived placement and tilt, returning `{ centreU, halfWidthU, peak, active }`.
- **source-verified** the live tick calls it with `input.hailActive ? 1 : 0` and the day's wind direction (`grid-tick.ts:886-893`).
- **source-verified** `cellDelta` maps a cell's `columnFraction` distance from the centre into `hailSwath01 = max(0, 1 - dist) * peak * shelter` (:275-284), a contiguous band across columns, and the value debits physical quality (stage 4).

## Gaps

- Passing probability 0 or 1 collapses the seeded roll: when `hailActive` is true the roll is always below 1, so the *probability* geometry (a rare swath) is never exercised from the live path; only the centre/width draws vary. Direct callers/tests are the only probabilistic users.
- The swath is indexed only by `columnFraction` (x), so it is an infinite vertical band rather than a finite storm footprint.

## Fix

- Pass the field's real hail probability instead of the boolean, and bound the band along rows as well (e.g., a rotated rectangle) if a finite footprint is intended.
