# Stage 2 — Seeded cell delta

Question: drive `cellDelta` twice at the same `--seed 1` and day; are the precip/temp/hail deltas identical?

## Source evidence

`cellDelta` (`src/farmbench/engine/spatial/weather-field.ts#cellDelta`) is a pure function with no mutable state and no wall-clock input:

- Temperature noise: `uniform(seed, 'weather', day, `${chunkKey}/${phase}/t`, salt)` where `chunkKey = chunkPhase(grid, chunkId)` and `salt = cellRngIndex(grid, cellIndex, 10)`.
- Precip residual: same coordinate with suffix `/p`, blended with `geometry.correlation` when `isWetDay` is supplied.
- Drift roll: suffix `/d` on the same coordinate.
- Geometry: `cellGeometryFor({seed, day, fieldId, col, row, ...})` plus the swath from `hailSwathForDay`.

`uniform` (`src/farmbench/core/rng.ts#uniform`) is stateless and keyed by `(seed, stream, day, phase, index)`; the prefix cache is a speed memo that cannot change a digest (`lat.md/simulation.md#Determinism`).

Therefore two calls with the same seed/day/phase/chunk/cell/options return identical values. This is a proof from source shape, not a probe.

## What is missing

- The bounds are not published as a readout: precip factor is clamped to `[0.25, 1.75]`, temperature noise is ±0.5 °C plus a profile delta clamped to `[-1.5, 1.5]`, and drift is a 0.08-threshold roll. The agent has no tool that shows any of them.

## Assessment

Determinism holds by construction. No runtime comparison was performed in this audit.

Runtime behavior: **not re-probed**.
