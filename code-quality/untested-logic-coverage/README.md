# Code quality analysis — untested logic coverage (the coverage closer)

**ANALYSIS ONLY — READ-ONLY AUDIT.** This folder contains documentation, not applied code changes. No source file, test, config, `lat.md/`, `README.md`, `CONTRIBUTING.md`, plan, or generated file was modified. Every "fix" below is an exact **proposal** recorded in [`findings-and-fixes.md`](findings-and-fixes.md) for a later, explicitly authorized implementation request.

## Purpose

Raise coverage where it changes risk: error paths, fallback warnings, boundary rejections, and determinism contracts should fail at the narrowest test instead of surfacing late as a golden-hash or full-season difference. The audit reads the design docs first, traces the six-step loop from `code-quality-prompts/08-untested-logic-coverage.md` §3, and verifies every claim against the actual source, existing suites, and `lat.md/tests/**` spec surface.

## Document index

| Document | Contents |
|---|---|
| [step-1-locate-gaps.md](step-1-locate-gaps.md) | Coverage output, zero-reference greps, and the located untested branches. |
| [step-2-pick-suite.md](step-2-pick-suite.md) | Suite placement (unit / property / integration) for each proposed test. |
| [step-3-write-the-test.md](step-3-write-the-test.md) | Test-writing recipe: seed, exact assertions, error codes, `// @lat:` backlinks. Full proposals live in `findings-and-fixes.md`. |
| [step-4-add-type-guards.md](step-4-add-type-guards.md) | `expect-type` contracts and their placement convention. |
| [step-5-keep-determinism.md](step-5-keep-determinism.md) | Fixed-seed strategy, wall-clock audit, repeatability plan. |
| [step-6-validation.md](step-6-validation.md) | Baseline `bun test`, `bun run test:coverage`, `bun run types`, `lat check` evidence and caveats. |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with Evidence / Effect / **PROPOSED Fix** and exact file/symbol-level detail. |

## Design inputs read (per §1 of the spec)

`lat.md/testing.md`, `lat.md/tests/tests.md`, `lat.md/tests/**` (permitted for this prompt), `lat.md/design-decisions.md`, `lat.md/error-model.md`, `lat.md/core-primitives.md`, `lat.md/invariants.md`, `lat.md/simulation.md`, `lat.md/providers.md`, `lat.md/persistence-formats.md`, `lat.md/provenance-integrity.md`, plus root `README.md` and `CONTRIBUTING.md`. No `plans/`, `deferred/`, or `lat.md/.cache/**` doc was read.

## Headline result

The baseline is not validation-clean in this environment: `bun run types` passes, but `bun test` exceeds an 8-minute wall clock with two observed failures/timeouts, and `lat check` reports 14 pre-existing errors (including six test `@lat:` backlinks to nonexistent spec sections). Focused coverage runs (not the golden/full-suite path) supply the branch evidence. All baseline defects were left untouched.
