# Step 5 — Keep determinism

`lat.md/design-decisions.md#Determinism first` and `lat.md/testing.md#Determinism and parallelism` require fixed seeds and canonical checksums, never wall-clock time or unseeded randomness.

## Rules applied to the proposals

1. `persistScoredRun` test passes `--seed 1` explicitly through the CLI args; it does not rely on `resolveSeed(settings, '1')` in fixed mode, which could be shadowed by `FARMBENCH_SEED_MODE=random` from the host environment — the injected environment map sets seed mode to `fixed`.
2. `applyHarvestCompletion` stone-damage test passes `seed: '1'` into `uniform(seed ?? 'farmbench', 'stones.damage', completedClock.day, …)` at :2448; the assertion is on the resulting damage/ledger outcome, not a raw float.
3. `invokeToolCore` guard tests use a synthetic session with a fixed seed and fixed clock; no `Date.now()` and no unseeded generator.
4. No golden fixture changes: the tests assert narrow outcomes rather than whole-run hashes, so `tests/golden/**` and `docs/reference/scripted-year-baseline.json` stay untouched.
5. Repeatability: the prompt requires running each new test twice; `bun test` could not be executed here, so this is a requirement for the implementation pass, not a result claimed by this audit.

## Explicitly not reused

`tests/unit/core/rng.test.ts:90-95` spawns a subprocess with a fixed seed for cross-process determinism — an appropriate pattern for RNG but overkill for the branch tests proposed here. Do not copy it into the CLI or dispatcher suites.
