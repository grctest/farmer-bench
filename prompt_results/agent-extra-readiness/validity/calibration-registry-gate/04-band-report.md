# Stage 4 - Band report

## Independent verdict from the band path

**source-verified.** `buildCalibrationRelease` computes:

- `acceptanceResults = evaluateCalibrationBands(CALIBRATION_BANDS,
  buildDefaultCalibrationObservations(root))` (calibration-report.ts:1306-1309);
- `acceptanceGate = calibrationAcceptanceGate(acceptanceResults)`
  (calibration-report.ts:1310);
- `evidence = calibrationEvidence(acceptanceResults,
  CALIBRATION_DEVIATION_REVIEWS)` (1311-1314).

`calibrationAcceptanceGate` returns its own `ok/status/reason/blockers`
(calibration.ts:1416-1485). It is an independent verdict in the sense that it
does not read the registry report - it is computed from band observations,
reviews and the acceptance-blocker registry.

## Independence caveats

- Both paths read the same source-register/catalog constants (through
  `collectSourceRegisterClaims` and band `sourceId`s), so they are not
  independent evidence of the same number, only independent evaluations.
- The band path's `asOf` defaults to the wall clock while the registry path has
  no date dimension.

## Outputs

`acceptanceGate`, `acceptance` summary and up to 50 `acceptanceDeviations`
appear in the printed report (calibration-report.ts:1428-1432) and
`acceptanceGate` is embedded in the V8 evidence file.
