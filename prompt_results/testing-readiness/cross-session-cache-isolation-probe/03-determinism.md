# Determinism

## What the design promises

- `lat.md/design-decisions.md#Determinism first`: every stochastic path is seed-addressed; `uniform` keys draws by `(seed, stream, day, phase, index)` with no mutable generator state.
- `lat.md/validity.md`: cross-run leakage breaks comparability.

## What the code does (source-verified)

- `src/farmbench/core/rng.ts#uniform` hashes a framed domain/seed/stream prefix with the day/phase/index suffix - a pure function. The prefix cache is keyed by the JSON coordinate pair and stores identical bytes, so a hit equals a fresh computation.
- `src/farmbench/core/canonical.ts#canonicalHash` is pure; state hashes include the seed only through the state the engine wrote.
- `src/farmbench/engine/spatial/parallel/rollup-cache.ts` caches are scoped and versioned; a hit returns exactly what a fresh `zoneMean` would (asserted by the cache tests described in `lat.md/testing.md#Determinism and parallelism`).
- `src/farmbench/validity/bundles.ts#compareRunArchives` compares two archives by path and hash without executing either run, so differently seeded runs remain comparable as evidence.

## Verdict

PASS for memoization: no cache in the audited set changes a draw, a hash or engine math. The exceptions are the mutable shared entries in 02, which are not memo caches but live state - they can change a hash by contaminating a session, which is exactly why they are findings.
