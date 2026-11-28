# Stage 4 — Band report

The band-acceptance path must produce an independent verdict.

## What works

`evaluateCalibrationBands` (`calibration.ts:1281-1287`) → `calibrationAcceptanceGate` (`:1333-1380`) → `calibrationEvidence` (`:1538-1588`) are called independently by `buildCalibrationRelease` (`:1097-1105`). The band verdict uses engine observations, not registry claims.

## What is broken or missing for an AI agent

[runtime-probed] 91 bands: 82 pass, 7 documented, 2 missing; gate `blocked`; accepted 5, rejected 2. This verdict is independent of the catalog claim gate (which was also blocked).

## How to fix it

No defect in independence. Add a test that the two verdicts are computed from different inputs (claims vs observations) so future refactors cannot accidentally merge them.

## Evidence

[runtime-probed] calibration report probe. [source-verified] `calibration-report.ts:1097-1105`.
