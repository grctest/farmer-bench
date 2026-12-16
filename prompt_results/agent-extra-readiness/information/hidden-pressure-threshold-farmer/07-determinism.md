# Stage 7 — Determinism

Question: does `--seed 1` reproduce the same pressure and treatment decisions?

## What works

- Every wildlife draw is `uniform(seed, 'wildlife', day, phaseCoordinate, index)` with no mutable state; the species set and iteration order are fixed by `WILDLIFE_IDS`, and field ids are stable (source-verified, `wildlife.ts` lines 202–260).
- The control record ids come from `uniquePrefixedId('WC', taken)`, a persisted high-water allocation, and efficacy is a function of install day and clock.
- The run seed is published on run config (`run-config.ts#publishWeatherSeed`), so a replay reproduces the draws exactly.

## What is broken or missing

- Nothing; determinism is structural.

## Evidence

- Source-verified: `wildlife.ts`; `core/rng.ts#uniform`.
