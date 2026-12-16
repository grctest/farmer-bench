# Stage 2 - Band evaluation

## Are all calibration bands evaluated against observed values?

**source-verified.** `scripts/calibration-report.ts#buildCalibrationRelease`
builds observations with `buildDefaultCalibrationObservations(root)`
(calibration-report.ts:1306-1309), then calls
`evaluateCalibrationBands(CALIBRATION_BANDS, observations)`. That function
(calibration.ts:1356-1362) maps over **every** band and looks up an observation
by id, so every band produces a result.

## Dispositions (calibration.ts:1290-1353)

- `pass` - observed inside `[min - tol, max + tol]`, where
  `tol = (max - min) * tolerancePct / 100`.
- `documented` - observed outside that widened band (a candidate waiver).
- `missing-observation` - no observation, or a null/non-finite value.
- `incompatible-units` - observation unit differs from the band unit.

Unit mismatch and missing values are hard blockers in
`calibrationAcceptanceGate` (calibration.ts:1425-1433).

## Coverage notes

- A band whose `tolerancePct` is undefined computes `NaN` tolerance, so every
  finite observation becomes `documented`; `assertCalibrationBand`
  (called by `evaluateCalibrationBand`) is expected to reject that, and a
  malformed band fails the release rather than passing.
- Observations whose ids are not in `CALIBRATION_BANDS` are silently ignored
  (no extra-observation check).
