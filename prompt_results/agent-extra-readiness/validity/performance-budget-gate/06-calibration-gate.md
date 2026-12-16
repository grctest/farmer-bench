# Stage 6 - Calibration gate

## Does `calibrationAcceptanceGate` turn band dispositions into a publish decision?

**Into the calibration script's exit code, not into V-publication
(source-verified).**

- `calibrationAcceptanceGate(results, reviews?, asOf?)`
  (calibration.ts:1416-1485) returns `{ok, status, reason, blockers, ...}`.
- Live consumer: `scripts/calibration-report.ts#buildCalibrationRelease`
  (1310, 1351-1359, 1372-1377). `runCalibrationReport` returns 1 when `!ok`
  (1442-1447), and the `calibration-report` step is in `RELEASE_COMMANDS`
  (release.ts:130-139), so a band rejection stops the release process.
- Not a consumer: `src/farmbench/validity/gates.ts#evaluateCalibration` (V8),
  which reads only the `metrics` array and each metric's `waived` boolean
  (gates.ts:981-1002). The `acceptanceGate` object written into the V8 evidence
  file (calibration-report.ts:1399) is ignored by V8.

## Consequence

The band acceptance decision gates the shell release chain but not
`farmbench publish` or the validity gate set. If an operator runs the publish
tool with a V8 evidence file, the acceptance gate's verdict is lost.

## Registry cross-check

The `calibration-release-gate` audit covers the agreement between this gate and
`src/farmbench/engine/calibration-registry.ts#calibrationReleaseGate`.
