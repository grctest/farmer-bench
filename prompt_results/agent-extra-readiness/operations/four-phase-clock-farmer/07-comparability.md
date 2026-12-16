# Stage 7 — Comparability

Question: do two `--seed 1` years produce identical tick/phase traces under the ruleset?

## What works

- **source-verified** `core/rng.ts#uniform` is stateless, addressed by
  `(seed, stream, day, phase, index)`, and `RNG_STREAMS` isolates domains, so a replay cannot
  consume another domain's sequence.
- **source-verified** `runTick`'s `assertSameSystemSet` plus `validateSystemOrder` make the
  system set and order part of the contract; `engine/facade.ts#stateHash` hashes canonical
  state, and `run-config.ts#resolveRunConfig` stamps one ruleset (`realism_v1`).
- **committed-artifact** `tests/unit/consequence-single-mode-determinism.test.ts` asserts a
  replayed seed yields an identical `stateHash` chain, distinct seeds diverge, and grid/herd
  draws do not perturb weather or livestock streams.
- **committed-artifact** `lat.md/design-decisions.md#Determinism first` records the
  `farmbench-rng-v2-blake2b-64` domain tag as stable.

## Gaps

- The clock trace itself (year/day/phase per tick) is implied by determinism of state, but no
  published artifact asserts the trace explicitly; a regression that swapped two systems
  symmetrically could still be caught only via state hash.

## Fix

- Add a golden trace assertion (`clockAtTick` sequence over 1460 ticks) beside the state-hash
  replay test for direct attribution.
