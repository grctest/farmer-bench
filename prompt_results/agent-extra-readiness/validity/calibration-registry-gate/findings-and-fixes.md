# Findings and fixes - calibration registry gate

## High

### H1. Registry verdict never reaches the V8 gate

- Where: `scripts/calibration-report.ts#runCalibrationReport` writes
  `v8.metrics/documented/accepted/rejected/acceptanceGate`
  (calibration-report.ts:1390-1406) but not `catalogGate`; the V8 consumer
  `src/farmbench/validity/gates.ts#evaluateCalibration` (gates.ts:981-1002)
  reads only `metrics`.
- Effect: `farmbench publish --evidence dist/validity-evidence.json` cannot see
  a registry rejection; only `bun run release` (which checks the script exit
  code) can.
- Fix: include `registryGate: {ok, status, blockers}` in the evidence file and
  fail V8 when it is not ok (or map registry blockers into `CalibrationBlockerEvidence`).

### H2. No per-id reconciliation between the two paths

- Where: `buildCalibrationRelease` ANDs the verdicts
  (calibration-report.ts:1351-1359); nothing compares a claim's status with the
  matching band result.
- Fix: join claims and bands by `sourceId`/`constantId` and emit
  `disagreements: [{id, registryStatus, bandDisposition}]`; treat
  `verified` vs non-pass as an error and include it in `ok`.

## Medium

### M1. `provisional` registry status is publishable without acceptance

- Where: `buildCalibrationReport` sets `publishable` for `provisional`
  (calibration-registry.ts:205-215), and `calibrationReleaseGate` returns
  `ok: true` before reading `acceptProvisional` (226-238).
- Fix: require `acceptProvisional` (with a `reviewId`) for `provisional`, as the
  doc comment implies.

### M2. Evidence file is written even when the gate is blocked

- Where: `runCalibrationReport` writes `--evidence-out` before deciding the
  exit code (calibration-report.ts:1387-1407).
- Fix: write the evidence only after `release.ok`, or stamp it
  `blocked: true` so a downstream consumer must reject it.

### M3. Registry measurements are optional

- Where: `CalibrationClaim.band`/`measuredDeviationPct` are optional
  (calibration-registry.ts:31-34); `collectCalibrationClaims` does not attach
  live observations.
- Fix: join the band observations onto claims in `buildCalibrationRelease` so
  the out-of-band registry blocker actually fires.
