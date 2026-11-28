# Step 1 — Stream inventory

Every stochastic path found uses a named stream from `RNG_STREAMS`; no `Math.random` or wall-clock draw reaches state.

## Evidence

- **source-verified:** `src/farmbench/core/rng.ts:7-91` publishes `RNG_STREAMS` and the `RNGStream` type; `uniform` at `:98` takes `(seed, stream, day, phase, index)`. The domain prefix is framed once and hashed with the day/phase/index suffix via BLAKE2b (high 53 bits → `[0,1)`); no mutable generator state.
- **source-verified:** `lat.md/simulation.md#Determinism` and `lat.md/design-decisions.md:13-17` document the stream model; `lat.md/design-decisions.md:73` records the 1024-entry prefix cache as a speed-only optimization.
- **source-verified:** `src/farmbench/engine/run-config.ts` and `weather.ts`, `market*.ts`, `events.ts`, `spatial/parallel/*` resolve streams through the named registry (no ad-hoc randomness found).
- **runtime-probed:** `bun test tests/unit/rng-isolation.test.ts` → 4 pass, 0 fail; reserved streams registered and isolated.

## Proposed work

None. Do not add a new stochastic domain without a named `RNGStream` entry; do not replace a stream draw with `Date.now()` or `Math.random()`.
