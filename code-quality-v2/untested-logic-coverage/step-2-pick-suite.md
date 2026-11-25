# Step 2 — Pick the suite

This document implements prompt §3.2. Each gap is assigned to the suite that matches the contract it protects; fast pure logic goes in `tests/unit/`, generated-input invariants in `tests/property/`. No live-provider (`tests/integration/`) test is proposed — no operator authorization was given.

| Finding | Suite | Target file | Rationale |
|---|---|---|---|
| F-01 `firstOrThrow` named failure | `tests/unit/core/` | `tests/unit/core/first.test.ts` (new) | Pure synchronous helper with an exact thrown message; fastest possible feedback for a fail-loud contract documented in `lat.md/core-primitives.md`. |
| F-02 `roundHalfEvenRatio` non-tie branches | `tests/unit/core/` | `tests/unit/core/money.test.ts` (extend) | Deterministic bigint arithmetic; belongs beside the existing tie tests under the same `// @lat:` block. |
| F-03 canonical typed rejections | `tests/unit/core/` | `tests/unit/core/canonical.test.ts` (extend) | Each rejection is a fixed input → fixed `TypeError` message; no generation needed. |
| F-04 `blockedAlternatives` crew branch | `tests/unit/tools/` | `tests/unit/tools/boundary.test.ts` (extend) | Pure set-filter helper in `tool-codes.ts`; the boundary suite already owns result-code taxonomy tests. |
| F-04 (integration cross-check, optional) | `tests/unit/` (not `integration/`) | `tests/unit/agent-readiness-v2-crew-solo.test.ts` or a new `tests/unit/runner/injured-owner-alternatives.test.ts` | If an end-to-end assertion is wanted, use a dispatcher session with an injured owner plus an employed worker; still provider-free and seed-addressed. |
| F-05 prompt late trims | `tests/unit/providers/` | `tests/unit/providers/p0-prompt-pipeline.test.ts` or `provider-paths.test.ts` (extend) | `buildDayPrompt` is pure given a session + max chars; an oversized observation fixture is deterministic with a fixed seed. |
| F-06 unseeded property tests | `tests/property/` | all `tests/property/**/*.test.ts` with bare `fc.assert` | Invariant family is already correctly placed; the fix is adding `{ seed: 1 }`, not moving tests. |
| F-07 calendar boundary rejects | `tests/unit/core/` | `tests/unit/core/calendar.test.ts` (extend) | Pure coordinate validation; belongs beside existing `RangeError` assertions. |
| F-08 accepted defensive gaps | none | n/a | Documented in the coverage ledger; no test added. |

## Suite conventions to preserve

- Every test file ends with a `Compile-time type contracts` block using `expect-type` (see `lat.md/testing.md:37-40`). Proposed contracts are in [step-4-add-type-guards.md](step-4-add-type-guards.md).
- Each top-level `describe` carries exactly one `// @lat:` backlink to a leaf section under `lat.md/tests/**` (`require-code-mention: true`). For extensions, reuse the existing backlink and bump the "Covers … with N tests" count; for new describes, add a leaf section with a one-sentence description first.
- Fixed seed for every stateful test (`createRun({ seed: '<stable-name>' })`); no wall-clock time, no live provider.
