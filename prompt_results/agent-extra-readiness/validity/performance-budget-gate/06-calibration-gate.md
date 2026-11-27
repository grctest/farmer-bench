# Stage 6 — Calibration gate

Intent: does `calibrationAcceptanceGate` turn calibration band dispositions into a publish decision?

## Source trace (source-verified)

- `src/farmbench/validity/calibration.ts#calibrationAcceptanceGate` — returns `{ok, status, blockers}` from band dispositions (definition near `:1295` per doc map).
- Only caller: `scripts/calibration-report.ts:100` import, `:1101` call inside `#buildCalibrationRelease`, which folds `acceptanceGate` into a printed report and sets process exit code. Not exported through `src/farmbench/public/ops-validity.ts`.
- The publication gate V8 (`gates.ts#evaluateCalibration:476-497`) reads `CalibrationMetricEvidence[]` supplied through `parseCalibrationEvidence` (`evidence.ts:197-230`) — not the acceptance-gate object.
- `scripts/release.ts#RELEASE_COMMANDS:30-55` contains no `calibration:report` step; `package.json#check:15` includes neither `calibration:report` nor `validity:gates` directly (it includes `release-check`, which delegates).

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Acceptance gate is real and fail-closed | source-verified | `calibrationAcceptanceGate` returns `blockers`; tests `tests/unit/validity/calibration.test.ts:149,157,190` assert `ok:false` on missing/mismatch/expired. |
| Acceptance gate decides inside a report only | source-verified | sole caller `scripts/calibration-report.ts#buildCalibrationRelease:1101`. |
| Acceptance result is not a V8 input | source-verified | `ValidityEvidence['v8']` is `{metrics}` only (`gates.ts:162`); `parseCalibrationEvidence` reads `metrics` array only. |

## Verdict
**Partially functional.** A rejected or scoped deviation is visible in a report but cannot be shown to flip `publishable` through the documented gate.

## Fix
Extend `ValidityEvidence['v8']` with `acceptanceGate: {ok, blockers}`, have `scripts/calibration-report.ts#buildCalibrationRelease` emit it in `--evidence-out`, make `parseCalibrationEvidence` carry it, and make `evaluateCalibration` fail when `acceptanceGate.ok === false`. Add `calibration:report` to `RELEASE_COMMANDS`.
