# Stage 4 — Band report

Trace the band-acceptance path; does it produce an independent release verdict?

## Trace

- `buildDefaultCalibrationObservations` measures engine/catalog values (weather ensembles, soil functions, catalog rows, operator-evidence values) keyed by observation id (`scripts/calibration-report.ts:454-1237`).
- `evaluateCalibrationBands(CALIBRATION_BANDS, observations)` (`src/farmbench/validity/calibration.ts`) returns per-band dispositions.
- `calibrationAcceptanceGate` (`src/farmbench/validity/calibration.ts:1409-1462`) blocks on `missing-observation` and `incompatible-units`, then blocks any `documented` deviation without a scoped `accept` review.
- Three known blockers remain red: `market-analyst-accuracy`, `market-analyst-bias` (missing observation) and `waterlogging-onset` (unreviewed deviation) (`lat.md/validity.md:33-37`).
- The acceptance verdict enters the combined `ok` (`scripts/calibration-report.ts:1350-1359`).

## Defect

`calibrationAcceptanceGate([])` returns `ok: true, status: 'pass'`. An empty result list is accepted. The live caller always supplies the full band set, so this is helper-level fail-open. Recorded as CAL-02.

## Gate

Effective: independent of the registry path and consumed by the combined release.
Evidence class: source-verified.
