# Release wiring

Stage: does `scripts/release.ts#runReleaseWorkflow` actually run the nightly gate, or only check that a script named `validity:gates` exists?

## What the code does

- `RELEASE_COMMANDS` includes a real `nightly-gate` step (`scripts/release.ts:175-186`):
  `bun run validity:gates -- --nightly --require-minimums --out dist/nightly-report.json`.
- `runReleaseWorkflow` runs steps in order and breaks on the first nonzero exit, recording `blockedBy = step.name` (`scripts/release.ts` loop). A blocked nightly therefore aborts the release.
- `writeReleaseJson` maps every executed step to `checks: [{name, exitCode}]` and adds a `nightly` block (`blocked`, `reportHash`) read from `dist/nightly-report.json` (`scripts/release.ts:472-533`).
- Existing unit test asserts the exact command order including `nightly-gate` (`tests/unit/scripts/security-release.test.ts:33-52`); we ran it and it passed (5 expect calls, 1 pass).

## What works

- The nightly gate is really invoked by `runReleaseWorkflow`, not merely referenced by name.
- `--require-minimums` is passed on the release path, so below-minimum counts block.
- The workflow aborts on the nightly step's nonzero exit code, and `dist/release.json` would carry `checks` with `nightly-gate` and `blockedBy: "nightly-gate"` when that step is the one that fails after the prior steps succeeded.

## Broken or missing

1. **No `--check` in the release step.** The step writes `dist/nightly-report.json` but never compares it to a committed baseline (see stage 5). It is an absolute-only gate.
2. **The nightly sweep runs twice per release.** The earlier `validity-gates --collect` step calls `createProductionVerifiers({collectHarnessEvidence: true})` (`scripts/validity-gates.ts:700-704`), which runs `collectVerifiedNightlyEvidence({engineSampleDays: 7})` → `runReleaseNightlyHarness` (`src/farmbench/validity/evidence.ts:286-290`, `src/farmbench/validity/production-verifiers.ts:143-153`). That is a second full 20,000-example + driver sweep before the dedicated `nightly-gate` step runs again.
3. **The blocked nightly artifact can be unobservable in `dist/release.json`.** If the embedded nightly in `--collect` blocks, the workflow stops at `validity-gates`; the dedicated `nightly-gate` step never runs, so `dist/nightly-report.json` is never written, and `writeReleaseJson` returns early when `collection.publishable !== true` (`scripts/release.ts:472-477`), leaving no `dist/release.json` checks list at all.
4. The `validity-publish` step does not pass `--baseline` (see stage 6).

## How to fix

- Cancel the duplicate nightly collection: either have `--collect` consume an existing nightly artifact (or skip the embedded sweep when the dedicated step runs), or drop the dedicated step and make the collect path the single owner while still writing the artifact.
- Always write a (blocked) `dist/release.json` or a separate blocked result when the collection fails so a reviewer can see which gate blocked and the nightly status.
- Pass `--check <committed-nightly-baseline>` and `--baseline committed` in the appropriate release steps.

## Evidence

- Source-verified: `scripts/release.ts:143-186,471-533`; `scripts/validity-gates.ts:700-704`; `src/farmbench/validity/production-verifiers.ts:143-164`; `src/farmbench/validity/evidence.ts:286-300`.
- Runtime-probed: relevant unit test passed (`bun test tests/unit/scripts/security-release.test.ts -t "release workflow includes"`).
- Not-observed: full `bun run release` dry run (requires a clean git worktree and runs every gate including years of driver sampling; time-bound).
