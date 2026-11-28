# Stage 7 — Determinism

## Contract

`--seed 1` must reproduce the same pressure and treatment decisions.

## Implementation and live-caller chain

All draws use `uniform(seed,'wildlife',day,phase,index)` with a stable phase coordinate (`rng.ts:98-122`; `wildlife.ts:203-216,240-251`). The decision uses only those draws plus catalog costs.

## Evidence

- **source-verified:** stateless hashing; no mutable RNG state.
- **runtime-probed:** repeated seed-1 calls reproduced pressure/observation values.

## Verdict

**Works.** No finding.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
