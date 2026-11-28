# Untested-logic coverage — read-only audit (re-run 2026-11-28)

Re-run of the coverage-gap audit against current source and the enforced `lat.md/tests/**` spec model. No test, spec or source file was edited; every proposed test is text-only in [findings-and-fixes.md](findings-and-fixes.md).

Role adopted: senior engineer raising coverage where it changes risk, not chasing a percentage. Grounding docs read first: `lat.md/testing.md`, `lat.md/tests/tests.md` and per-suite spec files, `lat.md/design-decisions.md`, `lat.md/error-model.md`, `README.md`, `CONTRIBUTING.md`. Unlike other prompts, `lat.md/tests/**` was read (explicitly permitted); `lat.md/.cache/**` was not.

## Index

| Document | Prompt §3 step |
|---|---|
| [step-1-locate-gaps.md](step-1-locate-gaps.md) | Locate untested branches and error paths |
| [step-2-pick-suite.md](step-2-pick-suite.md) | Choose unit / property / integration suite |
| [step-3-write-the-test.md](step-3-write-the-test.md) | Proposed fixed-seed tests with `@lat:` backlinks |
| [step-4-add-type-guards.md](step-4-add-type-guards.md) | `Compile-time type contracts` blocks |
| [step-5-keep-determinism.md](step-5-keep-determinism.md) | Fixed seed, no wall-clock/unseeded randomness |
| [step-6-validation.md](step-6-validation.md) | `bun test` / `test:coverage` / `types` / `lat check` evidence |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked test proposals + resolved items |
| [validation-evidence.md](validation-evidence.md) | Command outputs |
| [verification.md](verification.md) | Command ledger and blockers |

## Verdict

**Gaps remain at the newest/largest code; one prior gap partially closed.** `persistScoredRun` and `invokeToolCore` still have zero direct test references; `orchestrateSeason` input validation remains without a symbol-level rejection test. A new `tests/unit/engine/crop-completion.test.ts` now covers cover termination and stone-damage posting order, but has no `@lat:` backlink and no spec leaf. Prompt-named `errorMessage`, `canonicalToolCode`, `uniform`, `runTick`, `assertSameSystemSet` are already covered. [source-verified / runtime-probed]

## Evidence labels

- **[source-verified]** — direct read of `src/`, `tests/`, `lat.md/tests/**` on 2026-11-28.
- **[runtime-probed]** — symbol-reference scans over `tests/`, `lat check`, `tsc`, `biome`.
- **[committed-artifact]** — `lat.md/tests/tests.md` (`require-code-mention: true` specs), test files.

## Blockers

`bun` not installed → `bun test`, `bun run test:coverage`, `bun run types` not executed; gap location is source-verified via symbol-reference search, not coverage output. Fixed seed `--seed 1`; no live model provider.
