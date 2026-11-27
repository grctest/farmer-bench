# Untested-logic coverage — analysis-only audit

Read-only coverage-gap audit against current source and the enforced `lat.md/tests/**` spec model (2026-11-27). No test, spec or source file was edited; every proposed test is text-only in [findings-and-fixes.md](findings-and-fixes.md).

Role adopted: senior engineer raising coverage where it changes risk, not chasing a percentage. Grounding docs read first: `lat.md/testing.md`, `lat.md/tests/tests.md`, `lat.md/tests/unit-cli.md`, `lat.md/tests/unit-scripts.md`, `lat.md/tests/unit-core.md`, `lat.md/tests/unit-tools.md`, `lat.md/design-decisions.md`, `lat.md/error-model.md`, `README.md`, `CONTRIBUTING.md`. Unlike other prompts, `lat.md/tests/**` was read here (explicitly permitted), but `lat.md/.cache/**` was not.

## Index

| Document | Prompt §3 step |
|---|---|
| [step-1-locate-gaps.md](step-1-locate-gaps.md) | Locate untested branches and error paths |
| [step-2-pick-suite.md](step-2-pick-suite.md) | Choose unit / property / integration suite |
| [step-3-write-the-test.md](step-3-write-the-test.md) | Proposed fixed-seed tests with `@lat:` backlinks |
| [step-4-add-type-guards.md](step-4-add-type-guards.md) | `Compile-time type contracts` blocks |
| [step-5-keep-determinism.md](step-5-keep-determinism.md) | Fixed seed, no wall-clock/unseeded randomness |
| [step-6-validation.md](step-6-validation.md) | `bun test`, `test:coverage`, `types`, `lat check` evidence |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked test proposals |
| [verification.md](verification.md) | Command ledger and blockers |

## Verdict

**Real gaps at the newest/largest code.** `cli/commands/run.ts#persistScoredRun`, `engine/crop-completion.ts#applyHarvestCompletion` and `runner/dispatcher.ts#invokeToolCore` have no direct test references, while the prompt's other named targets (`errorMessage`, `canonicalToolCode`, `uniform`, `runTick`/`assertSameSystemSet`) are already covered and must not be duplicated. `bun test` and `test:coverage` could not run (`bun` missing); gap location is source-verified via symbol-reference search, not coverage output.
