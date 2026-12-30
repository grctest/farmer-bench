# Verification

Re-verified on 2026-12-30 against the current `src/`, `scripts/` and `lat.md/` tree. Fixed-seed runtime probes were executed; no provider was invoked.

## Source symbol anchors and live callers

| Anchor | File | Callers / references |
|---|---|---|
| `src/farmbench/validity/nightly-harness.ts#runNightlyHarness` | yes | `scripts/validity-gates.ts:200`; internally from `runReleaseNightlyHarness` (`nightly-harness.ts:374`); unit tests |
| `src/farmbench/validity/nightly-harness.ts#buildNightlyArtifact` | yes | `scripts/validity-gates.ts:207` |
| `src/farmbench/validity/nightly-harness.ts#NIGHTLY_DRIVER_SAMPLES` | yes | `nightly-harness.ts:269,343,373,386`; `gates.ts:754` |
| `src/farmbench/validity/nightly-harness.ts#NIGHTLY_EXAMPLE_COUNT` | yes | `nightly-harness.ts:268,343,372,384`; `gates.ts:752` |
| `src/farmbench/validity/nightly-harness.ts#runReleaseNightlyHarness` | yes | `src/farmbench/validity/evidence.ts:289` (`collectVerifiedNightlyEvidence`) |
| `src/farmbench/validity/nightly-harness.ts#nightlyEvidenceFrom` | yes | `src/farmbench/validity/evidence.ts:300` |
| `src/farmbench/validity/nightly-harness.ts#includeYearDrivers` (option) | yes | **no live caller** (`src/`/`scripts/` only define/check it; tests do not pass it) |
| `src/farmbench/validity/gates.ts#evaluateValidityGates` | yes | `validityReleaseReport` (`gates.ts:706`); `scripts/validity-gates.ts:150,412,709`; `publish-gate.ts:128` |
| `src/farmbench/validity/gates.ts#evaluateNightly` (internal) | yes | `evaluateValidityGates` (`gates.ts:682`) |
| `scripts/validity-gates.ts#runNightly` (internal) | yes | `main` (`scripts/validity-gates.ts:116-118`) |
| `scripts/release.ts#RELEASE_COMMANDS` | yes | `runReleaseWorkflow` (`scripts/release.ts` loop); test `tests/unit/scripts/security-release.test.ts:33-52` |
| `scripts/release.ts#runReleaseWorkflow` | yes | `scripts/release.ts` `import.meta.main`; unit tests |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/validity.md#Nightly harness` | yes (lines 13–17) |
| `lat.md/validity-evidence.md#Baselines` | yes (lines 7–13) |
| `lat.md/validity.md#Publication gates` | yes (lines 7–11, 73–79) |
| `lat.md/scripts-and-tooling.md` (release command order) | yes (line 63) |

## Runtime probe log (all seed 1)

| # | Command / call | Observed |
|---|---|---|
| 1 | `bun run scripts/validity-gates.ts --nightly --master-seed 1 --out /tmp/nightly-seed1.json` | exit 0, 12m43s; `examples 20000`, `driverSampleCount 2`, `driverSamples 20`, 10 day drivers, `horizonsSampled [1]`, `yearDriversIncluded false`, `blocked false`, `exampleFailures []`, `metamorphicFailures []`, `exploitViolations []`, `reportHash ff304cc9…`, `seedSetHash 792c4e6b…`, `artifact.schemaVersion 1` |
| 2 | `--nightly --master-seed 1 --examples 8 --driver-samples 1` | exit 0, `blocked false`, `seedSetHash a36b7122…` |
| 3 | `--nightly --master-seed 1 --examples 4 --driver-samples 1 --require-minimums` | exit 1, `blocked true`, `requireMinimums true`, `reportHash 0568fe8b…` |
| 4 | `runNightlyHarness({examples:4, driverSamples:1, driverIds:['noop_loop'], requireMinimums:true})` vs omitted | `blocked true` vs `blocked false` |
| 5 | `--nightly --master-seed 1 --examples 0 --driver-samples 0 --check /tmp/bogus-nightly-artifact.json` | exit 1, `artifactCheck.matched false`, `driversSampled` length 10 with 0 `driverSamples` |
| 6 | `buildNightlyArtifact('1', report)` vs `blocked`-flipped report | hashes differ (`436af6c7…` vs `b5caf051…`), `schemaVersion 1` |
| 7 | `evaluateValidityGates` V11 matrix | valid → pass; blocked/baselineFail/small/no-verifier/recompute-mismatch → fail |
| 8 | `bun run farmbench smoke --seed 1` | exit 0, 4 phases, `stateHash e4f7b0d0…` |
| 9 | `bun test tests/unit/scripts/security-release.test.ts -t "release workflow includes"` | 1 pass, 5 expect calls |

## Not observed

- A model-driven 365-day season through the public tool surface (no provider authorization); the CLI smoke `bun run farmbench smoke --seed 1` was run instead (exit 0, 4 phases, `stateHash e4f7b0d0…`).
- 365-day `evaluateRecomputedBaselineReleaseGate` recompute (single 365-day driver is ~38 minutes; time-bound).
- Full `bun run release` dry run (requires a clean worktree and runs every gate; time-bound).
- Tampering with a driver in `src/` (forbidden in this audit); the `--check` mismatch probe exercises the intended path.

## Summary

- Nightly gate is live, runs the published counts on seed 1, and hard failures/below-minimum counts can block.
- It is not a regression detector: no committed baseline is compared and the 365-day horizon is not sampled.
- V11 is fail-closed as a gate, but its `baselinePass` input is self-declared on the release path.
