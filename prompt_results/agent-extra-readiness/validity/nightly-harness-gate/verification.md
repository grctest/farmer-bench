# Verification

Re-verified on 2027-01-01 against the current `src/`, `scripts/` and `lat.md/` tree (implementation landed 2027-01-01; the pre-implementation audit was 2026-12-30). Fixed-seed runtime probes were executed; no provider was invoked.

## Source symbol anchors and live callers

| Anchor | File | Callers / references |
|---|---|---|
| `src/farmbench/validity/nightly-harness.ts#runNightlyHarness` | yes | `scripts/validity-gates.ts:200`; internally from `runReleaseNightlyHarness` (`nightly-harness.ts:374`); unit tests |
| `src/farmbench/validity/nightly-harness.ts#buildNightlyArtifact` | yes | `scripts/validity-gates.ts:207` |
| `src/farmbench/validity/nightly-harness.ts#NIGHTLY_DRIVER_SAMPLES` | yes | `nightly-harness.ts:269,343,373,386`; `gates.ts:754` |
| `src/farmbench/validity/nightly-harness.ts#NIGHTLY_EXAMPLE_COUNT` | yes | `nightly-harness.ts:268,343,372,384`; `gates.ts:752` |
| `src/farmbench/validity/nightly-harness.ts#runReleaseNightlyHarness` | yes | `src/farmbench/validity/evidence.ts:289` (`collectVerifiedNightlyEvidence`) |
| `src/farmbench/validity/nightly-harness.ts#nightlyEvidenceFrom` | yes | `src/farmbench/validity/evidence.ts:300` |
| `src/farmbench/validity/nightly-harness.ts#includeYearDrivers` (option) | yes | live caller `scripts/validity-gates.ts` `--include-year-drivers` (`runNightly`); unit test |
| `src/farmbench/validity/nightly-harness.ts#nightlyBaselinePin` | yes | unit test `tests/unit/validity/nightly-gate.test.ts`; baseline pin doc |
| `src/farmbench/validity/nightly-harness.ts#compareNightlyBaseline` | yes | `scripts/validity-gates.ts:263`; `nightly-status.ts:163`; unit test |
| `src/farmbench/validity/nightly-harness.ts#readNightlyArtifact` | yes | `src/farmbench/validity/evidence.ts:560`; unit test |
| `src/farmbench/validity/nightly-harness.ts#nightlyReportClean` | yes | `src/farmbench/validity/evidence.ts:547,563` |
| `src/farmbench/validity/nightly-status.ts#nightlyStatusSummary` | yes | `src/farmbench/tools/registry/observe.ts:1152` (`get_validity_status`); unit test |
| `src/farmbench/validity/evidence.ts#collectVerifiedNightlyEvidenceFromArtifact` | yes | `scripts/validity-gates.ts` `--nightly-artifact`; unit test |
| `src/farmbench/validity/gates.ts#evaluateValidityGates` | yes | `validityReleaseReport` (`gates.ts:706`); `scripts/validity-gates.ts:150,412,709`; `publish-gate.ts:128` |
| `src/farmbench/validity/gates.ts#evaluateNightly` (internal) | yes | `evaluateValidityGates` (`gates.ts:682`) |
| `scripts/validity-gates.ts#runNightly` (internal) | yes | `main` (`scripts/validity-gates.ts:116-118`) |
| `scripts/release.ts#RELEASE_COMMANDS` | yes | `runReleaseWorkflow` (`scripts/release.ts` loop); test `tests/unit/scripts/security-release.test.ts` |
| `scripts/release.ts#runReleaseWorkflow` | yes | `scripts/release.ts` `import.meta.main`; unit tests |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/validity.md#Nightly harness` | yes (lines 13–17) |
| `lat.md/validity-evidence.md#Baselines` | yes (lines 7–13) |
| `lat.md/validity.md#Publication gates` | yes (lines 7–11, 73–79) |
| `lat.md/scripts-and-tooling.md` (release command order) | yes (line 63) |

## Implementation verification log (2027-01-01)

| # | Command / call | Observed |
|---|---|---|
| 1 | `bun test tests/unit/validity/nightly-gate.test.ts` | 8 pass, 0 fail, 39 expect calls, 129.43s |
| 2 | `bun test tests/unit/scripts/security-release.test.ts` | 6 pass, 0 fail, 31 expect calls, ~55s |
| 3 | `bunx biome check src/farmbench/validity/nightly-harness.ts src/farmbench/validity/nightly-status.ts src/farmbench/validity/evidence.ts scripts/validity-gates.ts scripts/release.ts src/farmbench/tools/registry/observe.ts tests/unit/validity/nightly-gate.test.ts tests/unit/scripts/security-release.test.ts` | Checked 8 files, no fixes applied |
| 4 | `bun run scripts/validity-gates.ts --nightly --master-seed nightly --examples 4 --driver-samples 1 --smoke --out /tmp/nightly-smoke.json` | exit 0, `blocked: false`, `belowMinimums: false`, `requireMinimums: false`, `driversSampled` length 12, `driversSelected` length 12, `horizonsSampled: [1]`, `exampleFailureCount: 0` |
| 5 | `readNightlyArtifact` + `nightlyBaselinePin` + `compareNightlyBaseline` on `/tmp/nightly-baseline-artifact.json` | `matched: true`; pin `reportHash a5238898…`, `seedSetHash a8bd00a3…` (20,000 examples, 24 driver samples, 12 drivers, horizons `[1]`) |

## Prior fixed-seed probe log (seed 1, preserved)

| # | Command / call | Observed |
|---|---|---|
| 1 | `bun run scripts/validity-gates.ts --nightly --master-seed 1` | exit 0, 12m43s; `examples 20000`, `driverSamples 20`, `blocked false`, `horizonsSampled [1]`, `yearDriversIncluded false` |
| 2 | `--nightly --master-seed 1 --examples 4 --driver-samples 1 --require-minimums` | exit 1, `blocked true` |
| 3 | `runNightlyHarness` 4/1 `requireMinimums` true vs omitted | `blocked true` vs `blocked false` |
| 4 | `evaluateValidityGates` V11 matrix | valid → pass; blocked/baselineFail/small/no-verifier/recompute-mismatch → fail |
| 5 | `bun run farmbench smoke --seed 1` | exit 0, 4 phases, `stateHash e4f7b0d0…` |

## Not observed

- A fresh full 20,000-example nightly sweep in this pass; the committed pin re-validates against the recorded `/tmp/nightly-baseline-artifact.json` instead.
- A model-driven 365-day season through the public tool surface (no provider authorization).
- Full `bun run release` dry run (requires a clean worktree and runs every gate); the release workflow including the blocked-path release artifact is covered by unit tests.
- Repo-wide typecheck and full test suite (narrow verification only, per task).

## Summary

- Nightly gate is live, blocks on failure, and now fails closed when a fresh artifact drifts from the committed `docs/reference/nightly-baseline.json` pin.
- V11's `baselinePass` is fed by the recomputed operator-baseline gate on both release validity steps; the sweep runs once; blocked releases still write `dist/release.json`.
- `get_validity_status` exposes the nightly summary; `driversSampled`, minimums and failure reporting are honest.
