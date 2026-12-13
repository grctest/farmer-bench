# Stage 6 - Calibration gate

Question: does `calibrationAcceptanceGate` turn calibration band dispositions into a publish decision?

## What works

`calibrationAcceptanceGate` (`src/farmbench/validity/calibration.ts:1409`) blocks on missing observations and incompatible units, requires a scoped `accept` review for every documented out-of-band deviation, and returns an `ok` verdict with blockers and a reconciled blocker registry. Its only caller is `buildCalibrationRelease` (`scripts/calibration-report.ts:1310`), whose `ok` includes `acceptanceGate.ok` (`calibration-report.ts:1352-1361`), and `runCalibrationReport` exits 1 when `ok` is false unless `--report-only` (`calibration-report.ts:1440-1448`). The `calibration-report` step is in `RELEASE_COMMANDS` (`scripts/release.ts:129-140`), and its `--evidence-out` V8 metrics are consumed by the collect step (`release.ts:141-158`), where unwaived deviations fail V8 (`src/farmbench/validity/gates.ts:906-920`).

## What is broken

Nothing structural: the calibration decision reaches both a nonzero exit and the mandatory V8 gate. Note the two machine-readable blockers (`market-analyst-accuracy`, `market-analyst-bias`) remain open, so the calibration step is expected to fail until operator data exists (`lat.md/validity.md:29`, `:37`).

## Fix

None.

Runtime: not re-probed.
