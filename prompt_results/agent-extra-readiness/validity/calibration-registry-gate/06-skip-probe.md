# Stage 6 — Skip probe

## Intended contract

The persona must "omit the artifact one path consumes and see whether the other path still publishes." The relevant artifacts are the claim list for the registry path and the band observations/results for the acceptance path.

## What works

- Omitting **observations** is handled correctly when the full band pipeline runs: probe `evaluateCalibrationBands(CALIBRATION_BANDS, [])` → `calibrationAcceptanceGate` returns `{ok:false, status:'blocked', reason:'88 calibration band(s) lack usable evidence', blockerCount:88}`. `src/farmbench/validity/calibration.ts#evaluateCalibrationBand:1193-1200` marks each as `missing-observation`, and `#calibrationAcceptanceGate:1302-1314` blocks.

## What is broken or missing for an AI agent

- **Omitting claims publishes on the registry path.** Probe: `buildCalibrationReport([])` → `{status:'verified', publishable:true}`; `calibrationReleaseGate([])` → `{ok:true, reason:'all calibration values meet the confidence gate'}`. Live chain: `src/farmbench/engine/calibration-registry.ts#buildCalibrationReport:204-218` sets `status:'verified'` when `blockers.length===0 && summary.medium===0`, and `#calibrationReleaseGate:229-237` treats `report.publishable` as sufficient. An empty inventory is indistinguishable from a verified one.
- **Omitting the band results object also publishes.** Probe: `calibrationAcceptanceGate([])` → `{ok:true, status:'pass', reason:'all calibration observations are inside their bands'}` (`src/farmbench/validity/calibration.ts:1300-1342` has no empty-input guard). The two gates therefore both fail *open* when handed an empty artifact, which is the exact seam the prompt flagged as "one gate's artifact can be skipped by the other path."
- In the full CLI path, omitting only the catalog-provenance artifact does not fully skip claims because `collectSourceRegisterClaims()` still supplies 310-ish low-confidence rows; but those rows are also static, so there is no seed-derived artifact whose removal is detected as a release blocker.

## How to fix

1. Add hard preconditions: `calibrationReleaseGate` should return a `no-claims` blocker when `claims.length === 0` or when `claims.length < REQUIRED_SOURCE_CONSTANT_IDS.length`; `calibrationAcceptanceGate` should return a `no-results` blocker when `results.length === 0` and a `missing-bands` blocker when results do not cover `CALIBRATION_BANDS` ids.
2. Bind the precondition counts to the published contracts (`REQUIRED_SOURCE_CONSTANT_IDS`, `CALIBRATION_BANDS`) rather than hard-coded numbers.
3. Add tests asserting all four empty/partial-artifact probes fail closed, including `buildCalibrationRelease` with an empty catalog root.
