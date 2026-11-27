# Stage 6 — Calibration gate

**Question.** Does `calibrationAcceptanceGate` turn calibration band dispositions into a publish decision?

## Code trace

`src/farmbench/validity/calibration.ts#calibrationAcceptanceGate` (lines 1295-1345) is a real fail-closed decision: it blocks on `missing-observation`/`incompatible-units` dispositions, blocks on undocumented out-of-band deviations (via `deviationReviewFor`), and otherwise returns `{ok:true, status:'pass'|'documented', reason, blockers}`. Bands are produced by `evaluateCalibrationBands` (1243-1252) over `CALIBRATION_BANDS`.

**Live callers of `calibrationAcceptanceGate`** (repo-wide grep):

- `scripts/calibration-report.ts:99` (import), `:1053` (type), `:1095` — inside `buildCalibrationRelease`, which feeds `acceptanceGate.blockers` into its own `ok` aggregate (lines 96-101). `runCalibrationReport` (`calibration-report.ts:1165-1234`) prints the report and returns exit 1 when `!release.ok` unless `--report-only`.
- **No caller in `src/`, no caller in `scripts/release.ts`, no dispatcher/CLI tool.**

## What actually reaches V8 publication

The V8 gate in `src/farmbench/validity/gates.ts#evaluateCalibration` (lines 432-466) does **not** consume `calibrationAcceptanceGate`'s result. It consumes `evidence.v8.metrics: CalibrationMetricEvidence[]`, where each row is `{id, withinBand, waived?}` (`gates.ts:130-137, 159`). Those rows come from `parseCalibrationEvidence` (`src/farmbench/validity/evidence.ts:191-225`) reading a `--calibration-evidence` JSON file supplied to `validity-gates --collect`, or from `calibrationEvidence()` (`calibration.ts:1476-1525`) which re-derives `withinBand/waived` from band results.

So the acceptance gate's `{ok, blockers}` object is **report-only**; an equivalent, separately-derived decision reaches V8 only if an operator runs `scripts/calibration-report.ts --evidence-out` and then `validity-gates --collect --calibration-evidence`. Neither command is in `RELEASE_COMMANDS` (`scripts/release.ts:28-41`), so neither runs in the release workflow.

## Probe evidence

`--self-check` self-check evidence keys were `["v6","v7","v9"]`; V8 failed closed as `missing` (`release.results` V8:false). Adding a performance/calibration breach does not change those keys. The calibration report, when run standalone, can fail — but it is disconnected from release.

## Broken / missing for an agent

- The documented statement in `lat.md/validity.md#Calibration and performance` that `calibrationAcceptanceGate` "turns band dispositions into a publish decision" is only true *inside the calibration report script*, not at publication.
- A calibration deviation rejected by a scoped review produces `ok:false`/`blockers` that never appear in a release gate unless manual steps are taken.

## Fix

- Extend `ValidityEvidence['v8']` (`gates.ts:159`) with the acceptance gate result, e.g. `{metrics, acceptanceGate: {ok, blockers}}`, and make `evaluateCalibration` fail when `acceptanceGate.ok === false` or any blocker is present.
- Have `scripts/calibration-report.ts#buildCalibrationRelease` emit that field into its `--evidence-out` JSON (next to `metrics`) and have `parseCalibrationEvidence` carry it through.
- Add `bun run calibration:report` and `bun run validity:gates -- --collect --calibration-evidence <file>` to `RELEASE_COMMANDS` so the decision is enforced in `runReleaseWorkflow`.
