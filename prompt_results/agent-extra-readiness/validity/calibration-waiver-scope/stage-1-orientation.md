# Stage 1 — Orientation

The agent should see the bands, their ranges and the deviation-review rules.

## What works

`lat.md/validity.md:23-25` documents `CALIBRATION_BANDS`, `evaluateCalibrationBands` and the fail-closed scoped/expiring waiver via `CALIBRATION_DEVIATION_REVIEWS`/`deviationReviewFor`. The constants live at `src/farmbench/validity/calibration.ts:309` and `:1410`, with review metadata fields at `:1391-1407` (`sourceVersion`, `observedMin/Max`, `expiresOn`).

## What is broken or missing for an AI agent

No dispatcher tool exposes the band list or review rules to an in-season agent; the artifact is operator/CLI-only (`scripts/calibration-report.ts`).

## How to fix it

Add a read-only `get_calibration_status` tool that projects band ids, ranges and active review scopes from these constants.

## Evidence

[source-verified] `lat.md/validity.md:19-25`; `calibration.ts:309,1391-1410`; `tools/registry/` has no calibration tool.
