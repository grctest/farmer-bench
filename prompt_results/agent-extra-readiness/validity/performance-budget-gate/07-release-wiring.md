# Stage 7 - Release wiring

**Question:** is any performance/calibration failure part of `validityReleaseReport` or `scripts/release.ts#runReleaseWorkflow`?

## Wiring matrix (traced statically)

| Path | `comparePerformanceProfile` (p95 baseline) | `runPerformanceSuite` (budgets) | `calibrationAcceptanceGate` |
| --- | --- | --- | --- |
| Release workflow `scripts/release.ts#runReleaseWorkflow` | Yes, via the `validity-gates --collect` step (`RELEASE_COMMANDS`, lines 140-157; `runCollection` line 680) - but see reachability below | **No** | Yes, via the `calibration-report` step (lines 129-139) - exits 1 today on three open blockers |
| `scripts/validity-gates.ts --collect` | Yes: `publishable = report.publishable && verifiersSatisfied && performanceParity.pass` (lines 686-687) | No | Indirect only: V8 re-derives band acceptance from metrics |
| `scripts/validity-gates.ts --self-check` | Yes (line 373) | Yes (line 371) | Yes, through `release.publishable` in `pass` (lines 425-429) |
| `scripts/validity-gates.ts --profile` | Yes, strict (line 285) | No | No |
| `scripts/validity-gates.ts --nightly` | No | No | No |
| `bun run check` (`package.json`) | No | No | No |
| `bun run check-budgets` (inside `check`) | Separate bench baseline, not `PERFORMANCE_BASELINE` | No | No |
| `farmbench publish` (`src/farmbench/cli.ts` -> `evaluatePublicationGate`) | **No** | **No** | Yes, only through V8 metrics/blockers |

## What works

- The release workflow does run `validity-gates --collect`, and `runCollection` does include the baseline comparison in its exit code. The suspected seam "`comparePerformanceProfile` has no caller" is **false**: it has a production caller in `scripts/validity-gates.ts#runCollection` and therefore a release-path caller.
- `runReleaseWorkflow` stops on the first non-zero step and records `blockedBy` (lines 291-302, 320).
- The calibration acceptance gate is a hard release input, not just a report.

## What is broken/missing

**H-1 (High): the budget suite has no release, `check` or CI caller.** `runPerformanceSuite` is called only by `scripts/validity-gates.ts#runSelfCheck` (line 371). `--self-check` is not a `RELEASE_COMMANDS` entry, is not in `bun run check`, and there is no in-repo CI workflow. A breach of the 50 ms tick, 25 ms observation or 100 ms dispatch budget cannot block anything. Caller chain: `runPerformanceSuite` -> `runSelfCheck` -> `main(--self-check)`; no caller in `scripts/release.ts#RELEASE_COMMANDS`.

**M-6 (Medium): the release chain cannot reach the performance step on a clean checkout.** Two independent stops occur first: (a) `calibration-report` exits 1 on the three open acceptance blockers; (b) the `--collect` step reads `dist/validity-evidence-input.json` via `--base` (`scripts/release.ts`, line 17 and 148; `runCollection` lines 598-610), and that file does not exist in the repo (`dist/` is absent) - a missing file returns 1 before `runPerformanceProfile` is called at line 679.

**M-7 (Medium): the performance verdict is not carried into the release artifact.** `scripts/release.ts#writeReleaseJson` records `validity.publishable`, the report, `coverageContract`, `baselineGate` and `nightly`, but not `performanceParity` or the budget summary. `flattenValidityEvidence` writes only `collection.evidence` to `dist/validity-evidence.json`, which is what the `validity-publish` step consumes - performance is dropped from the artifact trail.

**M-9 (Medium): the self-check verdict is entangled with an always-red aggregate.** `runSelfCheck`'s `pass` requires `release.publishable` (lines 425-429), and V8 is red because of the open blockers, so the `performance` and `performanceParity` booleans are buried inside an aggregate that cannot be green. An operator cannot use `--self-check`'s exit code to decide whether performance passed.

**M-10 (Medium): `farmbench publish` itself is performance-blind.** `evaluatePublicationGate` computes `allowed` from `report.publishable`, verifiers, evidence completeness and the strict profile (`src/farmbench/validity/publish-gate.ts`, lines 98-104); `PerformanceProfile`/`PERFORMANCE_BASELINE` never enter `ValidityEvidence` or `ValidityGateId`. Outside the release wrapper an operator can publish with a breached profile.

## Fix

- H-1: add a `performance-budgets` step to `RELEASE_COMMANDS` (e.g. `validity:gates -- --self-check` or a dedicated `--budgets` mode), or call `runPerformanceSuite()` inside `runCollection` and include `performance.pass` in `publishable`. Add the same step to `bun run check`.
- M-6: create an empty `dist/validity-evidence-input.json` when absent (or default `--base` to `{}`), and reorder the performance report before calibration so its verdict is observable.
- M-7: include `performanceParity` and the budget summary in `writeReleaseJson` and in `flattenValidityEvidence`.
- M-9: report `harnessPass` and `release.publishable` separately (distinct exit codes or fields) so a performance verdict is readable on its own.
- M-10: add a performance evidence section to `ValidityEvidence` and a gate check (or fold it into V11) so `evaluatePublicationGate` fails closed on a breached profile.
