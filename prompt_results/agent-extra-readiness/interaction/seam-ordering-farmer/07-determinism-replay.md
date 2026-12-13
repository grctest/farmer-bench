# Stage 7 - Determinism replay

Prompt stage 7: replay with the same fixed seed and confirm ordering produces
identical results across runs.

## What works (source-verified)

- Draws are stateless and addressed by `(seed, stream, day, phase, index)`, so
  no mutable generator state can leak between systems -
  `lat.md/simulation.md:25-31`, `src/farmbench/core/rng.ts#uniform`,
  `src/farmbench/core/rng.ts#rngPhaseCoordinate`.
- State identity is canonical: keys are ordered by UTF-16 code units, never
  `localeCompare` - `src/farmbench/core/canonical.ts#canonicalHash`,
  `compareCodeUnits`.
- The engine contains no `Math.random`, `Date.now` or `new Date(` outside
  comments - grep over `src/farmbench/engine` returns only doc comments in the
  spatial modules.
- The tick is a plain array loop over a deterministically assembled array
  (`tick.ts:106-108`, `systems.ts:163-231`); sets and maps are populated in
  deterministic order. The seed is threaded from `run.seed` into every system
  (`facade.ts:344`, `systemSeed` in `src/farmbench/engine/system-seed.ts`).
- The system-set cache is keyed by catalog hash and an options digest
  (`facade.ts:319-329`), so the same run config resolves the same assembly.

## The important distinction

Determinism makes a replay **bit-identical for a given order**. It does not make
the order irrelevant. Because draws are addressed rather than sequential,
reordering systems does not reshuffle RNG streams, but it changes *which state*
each system sees and mutates - which is exactly how the scheduler/agronomy
inversion changes outcomes. A plain replay (same order twice) will pass even
with the inversion present; only a **counterfactual-order replay** (agronomy
before scheduler vs today) would expose it as a hash difference.

## What is not verified here

- No two-run hash comparison was executed: the batch rules forbid runtime
  probes and the full test suite. Runtime replay is **not re-probed**.
- No 365-day fixed-seed run was made; the expected setup for a future probe is
  `--seed 1`, the standard realism ruleset, two identical runs, compared by
  `canonicalHash` of the final state, then one run with `agronomy` moved before
  `scheduler` and the same actions replayed.

## Configuration-dependent (not nondeterministic) inputs

These change behaviour only when the environment or options change, and each is
part of the run fingerprint:

- `FARMBENCH_VALIDATE_SUMMARY` read at module load -
  `src/farmbench/engine/tick.ts:17-18`.
- `CHORE_RESERVE_OPT_IN_KEY` read inside the scheduler -
  `scheduler/index.ts:2238-2247`.
- `inspectionProbability` and catalog-dependent options threaded through
  `StandardSystemOptions` (`systems.ts:41-68`).

## Fix / recommendation

- Keep the deterministic draw design; it is sound.
- Add a replay test that runs the same seed twice and asserts one hash
  (regression for accidental wall-clock or iteration-order leaks).
- Add a **seam-order regression**: for a state with a known producer/consumer
  pair, run the tick in canonical order and in the swapped order, assert the
  pair's output differs only where intended - or, after the fix, assert the
  consumer output is identical because it derives the value at read time.
