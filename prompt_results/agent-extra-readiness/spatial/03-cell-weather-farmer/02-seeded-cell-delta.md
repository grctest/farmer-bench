# Stage 2 — Seeded cell delta

Question: driving `cellDelta` twice at the same `--seed 1` and day, are the precip/temp/hail deltas identical?

## What works

- **source-verified** `spatial/weather-field.ts#cellDelta` (:200-320) is pure: every draw is
  `uniform(seed, 'weather', day, <chunk/phase coordinate>, salt)` with `salt = cellRngIndex(grid, cellIndex, 10)`, so seed + day + chunk + cell fully determine `tempDeltaC`,
  `precipFactor`, `hailSwath01` and `driftExposure01`. There is no mutable RNG state
  (`core/rng.ts#uniform` is stateless).
- **source-verified** the outputs are clamped: `precipFactor` in [0.25, 1.75], hail and drift in [0, 1], so a pathological profile cannot produce negative water input.
- **committed-artifact** the weather-field tests exercise determinism and the swath geometry.

## Gaps

- `tempDeltaC` is one offset added to both `tMinC` and `tMaxC` (`cellWeatherInputs`, :321-344), so the diurnal range is unchanged; only the level shifts.
- The `frostPocketOffsetC`/`relativeElevationM` profile terms are opt-in (`CellDeltaOptions`) and no live caller passes them from run state (the grid tick passes only wind/isWetDay/convective intensity/microclimate inputs).

## Fix

- Apply separate min/max offsets if cell microclimate is meant to change the range, and thread the microclimate profile options from the field/run config.
