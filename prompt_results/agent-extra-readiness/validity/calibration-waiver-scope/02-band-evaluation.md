# Stage 2 - Band evaluation

From a `--seed 1` run, are all calibration bands actually evaluated against observed values?

## Trace

- `scripts/calibration-report.ts#buildCalibrationRelease` (`:1306-1310`) calls `evaluateCalibrationBands(CALIBRATION_BANDS, buildDefaultCalibrationObservations(root))` and then `calibrationAcceptanceGate(acceptanceResults)`.
- `evaluateCalibrationBands` (`src/farmbench/validity/calibration.ts:1357-1363`) maps **every** band through `evaluateCalibrationBand`, looking up the observation by band id.
- `evaluateCalibrationBand` (`:1291-1355`) returns one of `pass`, `documented`, `incompatible-units`, `missing-observation`, applying the tolerance (`(max-min)*tolerancePct/100`) before declaring a deviation.
- Observations come from `buildDefaultCalibrationObservations` (`scripts/calibration-report.ts`), which mixes the checked-in operator evidence file with computed weather/soil/catalog values.

## What works

- All 68 bands are evaluated: there is no subsetting, and a missing observation yields an explicit `missing-observation` result rather than being skipped.
- Unit mismatches are surfaced as their own disposition instead of being silently coerced.
- The tolerance is part of the band contract, so a value just outside min/max can still be `pass`.

## What is broken or missing for an agent

1. The evaluation is not driven by a `--seed 1` farm run: observations are catalog/operator values, not the state of a played season. The prompt's "from a --seed 1 run" framing has no wiring here.
2. `buildDefaultCalibrationObservations` reads the operator evidence file at module load (`lat.md/validity.md:27`), so a malformed file fails at import rather than with a band-level error.
3. `summarizeCalibrationBands` counts dispositions but nothing gates on the summary; the gate is separate.

## How to fix

- Add an observation source that projects a completed run's state (soil, weather, phenology) into band observations, keeping the catalog source as the second witness.
- Fail with a named error when the operator evidence file cannot be parsed.

## Evidence class

Source-verified. Runtime not re-probed.
