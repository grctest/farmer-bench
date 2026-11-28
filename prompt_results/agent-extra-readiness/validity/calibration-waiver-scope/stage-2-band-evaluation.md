# Stage 2 — Band evaluation

From a `--seed 1` run, all calibration bands must be evaluated against observed values.

## What works

`buildCalibrationRelease` (`scripts/calibration-report.ts:1065-1101`) calls `assertCalibrationBands(CALIBRATION_BANDS)` then `evaluateCalibrationBands(CALIBRATION_BANDS, buildDefaultCalibrationObservations(root))`; observations are engine/catalog outputs (`:298-…`).

## What is broken or missing for an AI agent

[runtime-probed] `bun run calibration:report -- --report-only` evaluated 91 bands: 82 pass, 7 documented, 0 incompatible, 2 missing. The only live caller chain is the CLI script — no `src/` engine or tool evaluates bands during a season.

## How to fix it

Wire `evaluateCalibrationBands` into the automated validity evidence path (V8) and expose a tool projection if in-run evaluation is intended.

## Evidence

[runtime-probed] calibration report probe log. [source-verified] `calibration-report.ts:1065-1101`; `calibration.ts:1281-1287`.
