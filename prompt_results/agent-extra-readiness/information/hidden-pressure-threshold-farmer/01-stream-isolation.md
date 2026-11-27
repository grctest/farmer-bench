# Stage 1 — Stream isolation

## Question

Does `RNG_STREAMS` isolate the `wildlife` draw by seed, day and field?

## Intended contract

`lat.md/design-decisions.md#Determinism first`: every stochastic path is seed-addressed through isolated streams.

## Evidence

- **Source-verified:** `src/farmbench/core/rng.ts#RNG_STREAMS:7-92` includes `'wildlife'` at `:72`; `uniform`/`rngPhaseCoordinate` take `(seed, stream, day, phase, index)` so a draw is addressed by seed, run day and phase coordinate.
- **Source-verified:** `src/farmbench/engine/wildlife.ts#wildlifePressure:197-225` draws through that stream; `src/farmbench/engine/soil-test.ts` and other systems use their own named streams.
- **Runtime-probed:** `RNG_STREAMS.includes('wildlife') === true`; `uniform('1','wildlife',8,'field-phase',0)=0.785731…` vs `uniform('2','wildlife',8,'field-phase',0)=0.486215…` — seed separates the same-day draw.

## Verdict

**Works.** No finding at this stage.
