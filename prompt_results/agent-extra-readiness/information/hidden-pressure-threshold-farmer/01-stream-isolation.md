# Stage 1 — Stream isolation

Question: does `RNG_STREAMS` isolate the `wildlife` draw by seed, day and field?

## What works

- `wildlife` is a registered stream name in `src/farmbench/core/rng.ts#RNG_STREAMS` (line 73), and `uniform` is stateless: `(seed, stream, day, phase, index)` fully determines a draw.
- `src/farmbench/engine/wildlife.ts#wildlifePressure` uses `rngPhaseCoordinate(clock.yearIndex, 'wildlife', 'field', field.id)` as the phase coordinate and the species index as the draw index (source-verified, lines 202–225). `wildlifeObservation` uses a distinct coordinate (`'scout'`, field id) so a sighting draw cannot repeat the truth draw (lines 232–260).
- No mutable generator state exists, so adding another wildlife draw cannot shift an existing stream.

## What is broken or missing

- Nothing; isolation is structural.

## Evidence

- Source-verified: `core/rng.ts` line 73 and `uniform`; `wildlife.ts` lines 202–260.
