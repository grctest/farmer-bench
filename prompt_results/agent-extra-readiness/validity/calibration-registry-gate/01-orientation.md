# Stage 1 — Orientation

The agent/operator should see both release paths and their inputs.

## What works

`CalibrationClaim`/`buildCalibrationReport`/`calibrationReleaseGate` live in `src/farmbench/engine/calibration-registry.ts:16,175,226`; the band path is `calibration.ts#evaluateCalibrationBands/#calibrationAcceptanceGate` (`:1281,1333`). Both are combined in `scripts/calibration-report.ts#buildCalibrationRelease` (`:1065-1169`). `lat.md/engine-support.md:51-57` and `lat.md/validity.md:23-25` document both.

## What is broken or missing for an AI agent

No in-season tool exposes either path; `buildObservation` has no calibration fields. Both verdicts are CLI/script-only.

## How to fix it

Expose a read-only `get_calibration_status` tool with `registry` and `bands` sub-objects sourced from the two report builders.

## Evidence

[source-verified] `calibration-registry.ts:16-262`; `calibration-report.ts:1045-1169`; `lat.md/engine-support.md:51-57`.
