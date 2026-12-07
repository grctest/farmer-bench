# Stage 3 — Registry report

Trace building the calibration report from claims; is a release verdict produced?

## Trace

- `buildCalibrationReport` (`src/farmbench/engine/calibration-registry.ts:175-220`) summarizes claims, counts per source/confidence, records metadata gaps and collects `claimBlockers`.
- `status` is `verified` when there are no blockers and no medium-confidence claims, `provisional` when there are no blockers but some medium claims, and `blocked` otherwise (`calibration-registry.ts:205-210`).
- `publishable` is `status === 'verified' || status === 'provisional'` (`calibration-registry.ts:214`).
- `calibrationReleaseGate` returns `ok: true` immediately when `report.publishable` (`calibration-registry.ts:230-238`).

## Defect

`buildCalibrationReport([])` produces `status: 'verified', publishable: true`. An empty claim set is treated as a passing release. The live caller always appends the source-register claims, so this is a helper-level fail-open rather than a reachable release bypass. Recorded as CAL-01.

Also, `publishable` for a `provisional` report is true without operator acceptance; `acceptProvisional` is only read when the report is *not* publishable (`calibration-registry.ts:242-252`). Recorded as CAL-04.

## Gate

Effective: produces a verdict, consumed by the release script. Fail-open edge cases noted.
Evidence class: source-verified.
