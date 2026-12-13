# Stage 7 - Acceptance gate

Trace the aggregate acceptance decision; is any improperly waived band rejected?

## Trace

`calibrationAcceptanceGate` (`src/farmbench/validity/calibration.ts:1409-1470`):

1. Any `missing-observation` or `incompatible-units` result -> `blocked` (`:1419-1433`).
2. Every `documented` (out-of-band) result must have `deviationReviewFor(...)?.decision === 'accept'`, otherwise `blocked` (`:1435-1449`).
3. Otherwise `ok: true` with status `documented` or `pass` (`:1450-1468`).

`buildCalibrationRelease` makes `ok` depend on `acceptanceGate.ok` and `evidence.rejected.length === 0` (`scripts/calibration-report.ts:1351-1361`), and `runCalibrationReport` exits 1 when `!ok` (`:1442-1448`).

## What works

- Within the calibration report, an improperly waived band is rejected: a documented deviation without an accept review blocks the report.
- The report also fails on missing observations and unit mismatches, consistent with the fail-closed doc.

## What is broken or missing for an agent

1. **The V8 gate does not use this decision.** `evaluateCalibration` (`src/farmbench/validity/gates.ts:906-927`) only reads `{id, withinBand, waived}` from the evidence file. `evaluatePublicationGate` surfaces `calibrationBlockers` but never consults them in `allowed` (`src/farmbench/validity/publish-gate.ts:93-126`). So the aggregate acceptance decision does not constrain publication.
2. **The report writes V8 evidence before exiting nonzero** (`scripts/calibration-report.ts:1387-1408` before `:1442-1448`). A blocked calibration still produces `dist/calibration-evidence.json` that a later command can consume.
3. The acceptance gate's `ok` is not part of the emitted V8 evidence file (only `metrics`, `documented`, `accepted`, `rejected`, `acceptanceGate` object), and `parseCalibrationEvidence` ignores `acceptanceGate`.

## How to fix

- Include `acceptanceGate.ok` in the V8 evidence and require it in `evaluateCalibration` (or fail evidence parsing when `ok` is false).
- Do not write `--evidence-out` when the report is blocked, or mark the artifact `blocked: true` and reject it on parse.
- Consult `calibrationBlockers` in the publication decision or remove the field.

## Evidence class

Source-verified. Runtime not re-probed.
