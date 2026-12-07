# Stage 6 — Skip probe

Omit the artifact one path consumes and see whether the other path still publishes.

## Probe (source arithmetic, not runtime)

- Omit all registry claims: `buildCalibrationReport([])` → `status 'verified'`, `publishable true`; `calibrationReleaseGate([])` → `ok true` (`calibration-registry.ts:205-237`).
- Omit all band observations: `calibrationAcceptanceGate([])` → `ok true` (`calibration.ts:1409-1431`). Note `evaluateCalibrationBands` with the full `CALIBRATION_BANDS` set would instead produce `missing-observation` for every band, so the live path stays blocked.
- In the combined function, omitting band evidence does not let the registry path publish: `ok` requires `acceptanceGate.ok`, and the registry gate cannot override it (`scripts/calibration-report.ts:1351-1359`).

## Verdict

The combined release path cannot be skipped. Both individual helpers accept an empty artifact, so a future caller that drops one input would get a false pass. Recorded as CAL-01/CAL-02.

## Gate

Settled in the combined path; not settled at helper level.
Evidence class: source-verified (arithmetic).
