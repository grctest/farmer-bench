# Step 5 — Keep determinism (proposed only, not applied)

This document implements prompt §3.5: no wall-clock, no unseeded randomness, and proof of repeatability by running twice.

## Fixed-seed policy applied to proposals

| Finding | Seed strategy |
|---|---|
| F-01 `first.test.ts` | Pure arrays; no RNG, no clock. No seed required. |
| F-02 `roundHalfEvenRatio` | Pure bigint; no seed. |
| F-03 canonical rejections | Pure constructors; no seed. |
| F-04 `blockedAlternatives` | Pure set inputs; no seed. |
| F-05 prompt trims | `createRun({ seed: 'p0-late-trims' })` and day index `1`; the observation fixture is built deterministically, never from `Date.now()`. |
| F-07 calendar rejects | Pure integer inputs; no seed. |

## Gap found: unseeded fast-check properties (F-06)

Evidence from read-only grep:

```
=== fc.assert call sites in property tests ===
35
=== all 'seed:' occurrences in property tests ===
tests/property/core/rng-calibration.test.ts:182:      { seed: 1, numRuns: 20 },
tests/property/engine/opening-scenarios.test.ts:51:      seed: 'opening-replay',
tests/property/engine/seed-variation.test.ts:16:    const first = await createRun({ seed: 'seed-replay' });
tests/property/engine/seed-variation.test.ts:17:    const second = await createRun({ seed: 'seed-replay' });
```

Only 1 of 35 `fc.assert` calls pins its generated inputs. The other 34 use fast-check's random seed, so a failure is not reproducible from the test file alone — contrary to §3.5 ("never use unseeded randomness; prove the test is repeatable by running it twice") and to `lat.md/design-decisions.md#Determinism first`. Proposed fix: add `{ seed: 1, numRuns: <current default> }` to each `fc.assert` (see [step-3](step-3-write-the-test.md#f-06--unseeded-fast-check-properties)). This is a seed-only change; no assertion is weakened.

## Prior wall-clock issue is now fixed

`readRetryAfterMs` at `src/farmbench/providers/types.ts:107` now accepts `nowMs: number = Date.now()`, threaded through `classifyProviderError` at `:135`, and `tests/unit/providers/provider-paths.test.ts:209-224` passes a fixed `nowMs = Date.parse('2026-01-01T00:00:00.000Z')` to assert the HTTP-date branch (`2000` ms) and numeric/ms heuristics. Prior audit F-04 is closed; no new seam is proposed.

## Repeatability evidence (current tree, read-only)

Focused suites were run twice with identical results:

```
$ bun test --coverage tests/unit/core tests/unit/tools/boundary.test.ts \
    tests/unit/tools/tool-arg-keys.test.ts tests/unit/tools/insurance-readiness-fixes.test.ts \
    tests/unit/providers tests/unit/persistence
196 pass / 0 fail / 4176 expect() calls / Ran 196 tests across 33 files. [23.23s]  (run 1)
196 pass / 0 fail / 4176 expect() calls / Ran 196 tests across 33 files.  (run 2 with lcov redirected)
```

Property bundle (run twice): `57 pass / 0 fail / 160773 expect() calls / Ran 57 tests across 13 files.` — `[3.42s]` then `[3.26s]`.

A fixed seed is nonetheless required because fast-check may generate different inputs on different runs even when all assertions pass; "passes twice" does not prove a future failure is reproducible.

## What was NOT done

No live provider was invoked, no wall-clock-based assertion was added, and no test was changed to make a failing check pass. The full-suite failures are recorded as blockers in [findings-and-fixes.md](findings-and-fixes.md) and left untouched.
