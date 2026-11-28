# Step 1 — Find mutations

No direct mutations of `FarmState` were found in `src/`. The previous latent concern has moved from source into a stale test.

## Evidence

- **runtime-probed:** 0 matches for `state\.<field>\.(push|splice|pop|shift|unshift)(` across `src/**/*.ts`; 0 direct assignments to `state.<field>` in `src/farmbench/engine/**` after excluding declarations/comparisons.
- **source-verified:** `src/farmbench/runner/dispatcher.ts:378-389` — `createSession` builds a fresh copy (`{...run, state: {...run.state, extendedSystems: {...(extended ?? {}), marketRhythm: {appliedReports: []}}}}`) when the seam is absent. It does not write through `run.state`.
- **source-verified:** `src/farmbench/engine/facade.ts#restoreRun` deep-isolates a restored run with `structuredClone`, so a returned run cannot alias the caller's snapshot (`lat.md/design-decisions.md:33`).
- **runtime-probed:** `bun test tests/unit/p0-canonical-persistence.test.ts` → 8 pass, 1 fail; the failing test is the stale mutation expectation (step 5).

## Proposed work

Fix the stale test (I1); no source mutation rewrite is required. Do not introduce an in-place write while "fixing" the test.
