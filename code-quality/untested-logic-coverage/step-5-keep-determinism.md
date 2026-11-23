# Step 5 — Keep determinism

The rule from `code-quality-prompts/08-untested-logic-coverage.md` §3.5: never use wall-clock time or unseeded randomness, and prove repeatability by running the test twice. `lat.md/design-decisions.md#Determinism first` and `lat.md/tests/unit.md#no wall-clock in engine paths` explain why wall-clock reads are a correctness issue here, not just a flaky-test nuisance.

## Seed plan

| Proposed test | Determinism setup |
|---|---|
| Harness classification / tool predicates | Pure classifier and table checks; no RNG. Use a fixed run seed (`'harness-boundary-1'`) only if a session fixture is needed. |
| Persisted boundary parsers | Pure string/object inputs; no seed. Use `createRun({ seed: 'persisted-boundary-1' })` to build the happy-path fixture before mutating it into a rejection. |
| RNG coordinate validation / `choice` hole / `gamma` scale=0 | Every call uses the literal seed `'rng-boundary-1'` plus fixed `day`, `phase`, and `index`. |
| Prefix-cache eviction property | `fc.assert(..., { seed: 1, numRuns: 20 })`; generate distinct seeds with `fc.string()` and verify draws before and after eviction are identical. |
| Provider classification | Synthetic error objects only; no adapter call, no network, no time. |

## Wall-clock finding (important)

`readRetryAfterMs` in `src/farmbench/providers/types.ts:124-125` computes an absolute `Retry-After` HTTP date as `Math.max(0, date - Date.now())`. Any test that asserts the resulting `retryAfterMs` is inherently non-repeatable, and `Date.now()` is a real wall-clock read inside a pure-looking classifier. Proposed fix (documentation only, **not applied**): add an optional injected `nowMs: number = Date.now()` parameter to `readRetryAfterMs` and thread it from `classifyProviderError`, so a test can pass a fixed epoch and assert an exact millisecond value. Alternatively, assert only `retryAfterMs >= 0` for the date branch and keep exact assertions for numeric/string-seconds branches — but that weakens the contract and is the less preferred option.

## Repeatability proof (to run after implementation, not run here)

```sh
./node_modules/.bin/bun test tests/unit/core/rng.test.ts tests/unit/core/rng-distributions.test.ts
./node_modules/.bin/bun test tests/unit/core/rng.test.ts tests/unit/core/rng-distributions.test.ts
```

The two runs must produce identical pass counts and identical pinned numbers. The same double-run applies to the property suite (fast-check seed 1) and the provider boundary suite. No golden hash should move, since none of these tests mutate committed state or fixtures.

## What this audit did not do

No test was run twice as a *new* test proof because no test was added. The baseline full `bun test` was observed to be non-deterministic in duration under parallel sub-agent load (see [step 6](step-6-validation.md)); that is an environmental caveat, not evidence about the proposed tests.
