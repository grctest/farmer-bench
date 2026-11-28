# Stage 6 — Calibration gate

Verdict: partially functional (report-only). Evidence: source-verified.

`calibration.ts#calibrationAcceptanceGate:1333-1380` fails closed on missing observations, unit mismatches and unreviewed out-of-band deviations; scoped waivers come from `CALIBRATION_DEVIATION_REVIEWS`/`deviationReviewFor`. Its sole production caller is `scripts/calibration-report.ts:1101` inside `buildCalibrationRelease`; that report's `acceptanceGate` is emitted at `:1165` and `:1218` but no release step consumes it.

`gates.ts#evaluateCalibration:487-508` (V8) independently checks `CalibrationMetricEvidence[]` (`withinBand`, optional `waived`). It does not read the acceptance object, so band dispositions (`documented`, `incompatible-units`, `missing-observation`) cannot reach V8 through typed evidence. `RELEASE_COMMANDS` (`scripts/release.ts:94-119`) contains no `calibration:report` step.

Fix: carry `acceptanceGate` into v8 evidence and fail V8 on `ok:false`; add the report command to release (P14-F4).
