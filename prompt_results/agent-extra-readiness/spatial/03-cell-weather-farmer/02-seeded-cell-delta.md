# Stage 2 — Seeded cell delta (same seed/day → same delta?)

## Intent from the docs

- `lat.md/weather.md` — every draw is keyed by seed, day and a named RNG stream; replays are
  byte-identical; per-cell weather is a derived view, not independent randomness.
- `lat.md/simulation.md#Determinism` — `uniform` is stateless, addressed by
  `(seed, stream, day, phase, index)`; no mutable generator can leak between draws.
- `lat.md/spatial-internals.md#Cell addressing and hashing` — `cellRngIndex` salts a chunk-local
  offset per layer-use; `chunkPhase` embeds `grid/<fieldId>/chunk/<chunkId>`.

## What works (source-verified, not re-probed)

- `src/farmbench/engine/spatial/weather-field.ts#cellDelta` (:200-314) computes four values:
  - `tempDeltaC` = `(uniform(seed,'weather',day,`${chunkKey}/${phase}/t`,salt) - 0.5) * 1.0`
    plus bounded elevation lapse/frost offset (:242-245).
  - `precipFactor` = correlation-weighted residual, optionally blended with the field's
    stratiform/convective split when `isWetDay` is supplied (:262-279).
  - `hailSwath01` = `min(1, max(0,1-dist) * swath.peak * shelter)` (:280-289).
  - `driftExposure01` = seeded Bernoulli roll against `DRIFT_EXPOSURE_FACTOR * downwind`
    (:290-312).
- The addressing is fully deterministic and order-independent:
  `cellRngIndex(grid, cellIndex, 10)` (:239) and `chunkPhase(grid, chunkId)` (:238) from
  `grid.ts`, stateless `core/rng.ts#uniform`, `day` = clock day and `phase` = clock phase. There
  is no mutable RNG state, wall clock, or iteration-order dependence in the helper.
- Geometry is also seeded: `cellGeometryFor` (:90-123) uses `convectiveCellForDay(seed, day)`
  and `convectiveRainCorrelation(distanceKm)`; `hailSwathForDay` (:147-193) draws salts 40-43
  on the `weather` stream keyed `grid/<fieldId>/swath`.
- `CellWeatherDelta` is a fixed structured record (:58-67); `cellWeatherInputs` (:321-344) is a
  pure transform of `(day precip, day tMin, day tMax, delta)`.

**Conclusion:** at the same `--seed 1`, day, field, chunk and cell, all four delta values are
identical on repeated calls — derived statically from the seed-addressed draw contract. A
fixed-seed dispatcher/script probe was **not** run per the operator constraint; this is a
source-verified determinism claim, not an observed one.

## What is broken or missing

- No functional break in the delta itself. The only caveat is that two of the four values are
  degraded by their callers before/after this stage: the hail probability is collapsed at
  `grid-tick.ts:944` (see [05-hail-swath.md](05-hail-swath.md)) and the drift value is only
  consumed as a same-cell retention factor (see
  [07-crop-and-spray-outcome.md](07-crop-and-spray-outcome.md)).
- `isWetDay`/`convectiveCellIntensity` are optional on `cellDelta`; if a caller omits them, the
  legacy correlation-only precip factor is used. The live tick supplies them
  (`grid-tick.ts:923-926`), so this is not a live defect.

## How to fix

- None required for determinism. If a runtime assertion is ever wanted, add a unit-level
  `cellDelta(seed='1', day, ...)` duplicate-call equality check; do not use a live model provider.

## Evidence

- `src/farmbench/engine/spatial/weather-field.ts#cellDelta` (:200-314), `#hailSwathForDay`
  (:147-193), `#cellGeometryFor` (:90-123), `#cellWeatherInputs` (:321-344).
- `src/farmbench/core/rng.ts#uniform` (stateless draw), `grid.ts#cellRngIndex`/`chunkPhase`.
- Live caller chain: `grid-tick.ts#applyGridTickToState` → `runCellKernels` (:1652-1691) →
  `updateDirtyChunks` (:1663) → `cellDelta` (:1002-1016).
