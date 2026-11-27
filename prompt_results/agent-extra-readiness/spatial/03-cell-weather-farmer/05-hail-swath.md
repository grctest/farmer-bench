# Stage 5 — Hail swath

Question: is `hailSwathForDay` a contiguous seeded band that actually reaches physical quality?

## Source-verified geometry

`src/farmbench/engine/spatial/weather-field.ts#hailSwathForDay:70-104`: day must be 1–365; a single `uniform(seed,'weather',day,'grid/<fieldId>/swath',40)` draw decides activity (`roll < hailProbability`); centre, half-width (0.05 + 0.15 × draw) and peak (0.35 + 0.65 × draw) come from salts 41/42/43. `cellDelta:131-135` applies a linear falloff `max(0, 1 - |columnFraction - centreU| / halfWidthU) * peak` only when `swath.active`.

`grid-tick.ts#updateDirtyChunks:638` converts `hailSwath01` into a physical-quality debit; `:917-919` marks all chunks dirty on an active hail event so the whole field sees the swath.

## Runtime probe [runtime-probed]

`pure.ts`, seed 1, day 100, probability 1: `{centreU: 0.6660, halfWidthU: 0.1305, peak: 0.6591, active: true}`; probability 0 → inactive centre 0.5, halfWidth 0, peak 0. `state.ts` mapped the band onto a 10 m grid: contiguous worked columns **11, 12, 13, 14, 15** with intensities 0.219 / 0.485 / 0.567 / 0.301 / 0.036; all other columns 0.

## What works / what is broken

The swath is genuinely contiguous, seeded and reaches the per-cell physical channel through the live tick. No geometry is caller-supplied. The agent cannot see the band via tools (F2), only its downstream effect on `qDay` if that were exposed.

## Fix

Publish swath centre/width/peak and per-zone physical quality in `get_grid_status`; add a test asserting contiguity and that the highest-intensity column has the lowest physical quality after a tick.
