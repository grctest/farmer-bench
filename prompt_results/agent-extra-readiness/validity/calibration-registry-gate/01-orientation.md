# Stage 1 - Orientation

## Two release paths named by the docs

- Registry path: `lat.md/engine-support.md#Rules and calibration` -
  `src/farmbench/engine/calibration-registry.ts#CalibrationBand` "registers
  calibration claims so a published band can be checked against a measurement
  rather than trusted as prose"; `calibrationReleaseGate` is the fail-closed
  gate.
- Band path: `lat.md/validity.md#Calibration and performance` -
  `CALIBRATION_BANDS`, `evaluateCalibrationBands`,
  `calibrationAcceptanceGate`.

## What an agent/operator can see

`scripts/calibration-report.ts#buildCalibrationRelease` returns one combined
record (`CombinedCalibrationRelease`, calibration-report.ts:1239-1257) with
`report` (registry), `acceptance`/`acceptanceGate`/`acceptanceResults` (bands),
`sourceCoverage`, `sourceBandCoverage`, `provisionalGap`, `deviationReviews`,
`evidence` and `operatorEvidence`. `runCalibrationReport` prints them and
exits nonzero when `ok` is false (1382-1448).

## Inputs

Registry claims: `collectCalibrationClaims(root)` plus
`collectSourceRegisterClaims()` (1285-1288). Band observations:
`buildDefaultCalibrationObservations(root)` (1306-1309), from the checked-in
operator evidence file plus computed values.
