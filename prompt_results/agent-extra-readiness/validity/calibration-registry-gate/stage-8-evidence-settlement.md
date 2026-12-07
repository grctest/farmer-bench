# Stage 8 — Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that both release paths agree, or is one advisory?

## Trace

- Calibration is evaluated over catalog/engine constants and the checked-in operator evidence file, not over a specific season's farm state. The 365-day run is not an input to `buildCalibrationRelease`.
- Evidence is emitted as JSON by `runCalibrationReport`, optionally written to `--evidence-out` for V8 (`scripts/calibration-report.ts:1387-1407`).
- V8 consumes calibration metrics through `parseCalibrationEvidence` and the publication gate surfaces valid blocker rows without consulting them in `allowed` (`lat.md/validity.md:37`, `lat.md/validity-evidence.md:59-77`).

## Assessment

Agreement is observable only as the combined `ok`/exit code and the concatenated blocker list. There is no artifact that states "registry and bands agree per band". The registry `report.publishable` remains an independent, potentially stale flag. Both gates are *effective* (they can block release), but the agreement itself is not directly observable. Recorded as CAL-03.

## Gate

Observable (combined verdict), not repeatable as a per-band agreement record. Runtime not re-probed.
Evidence class: source-verified.
