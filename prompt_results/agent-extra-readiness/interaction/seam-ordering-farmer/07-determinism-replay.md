# Stage 7 - Determinism replay

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- The order is a constant tuple, so a replay of the same seed with the same catalog and calls runs systems in the same sequence (tick.ts:26-43, 102-104).
- All stochastic draws are seed/stream/day/phase/index addressed
  (`src/farmbench/core/rng.ts#uniform`), so ordering-sensitive state changes still replay bit-identically.
- The golden canary compares 24 consecutive `snapshot(run).stateHash` values
  (`tests/golden/noop-run.test.ts`, `tests/golden/canary-hashes.ts`), and the
  scripted reference year is hash-checked by `scripts/check-reference-year.ts`.

## What is broken or missing

- Determinism does not imply correctness: a replay reproduces the one-phase-lag behaviour exactly, so the ordering bug is stable and invisible to hash comparison.
- No ordering-specific replay (permute systems, compare) exists, because
  `validateSystemOrder` would reject the permutation anyway.

## Fix

- Add a unit test that constructs the agronomy/scheduler pair on a synthetic state where trafficability flips, and asserts the intended visibility (same tick) - it will fail today and pin the fix.
