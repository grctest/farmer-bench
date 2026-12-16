# Stage 3 - Registry report

## Does building the report from claims produce a release verdict?

**Yes (source-verified).**

`buildCalibrationReport(claims)` (calibration-registry.ts:175-220):

- counts claims by source and confidence and records metadata gaps;
- collects blockers per claim (`claimBlockers`, 113-155): missing id, missing
  source, `estimate` source, low confidence, and out-of-band when a band and a
  measured deviation are both present;
- derives `status`:
  - `blocked` if any blocker,
  - `provisional` if no blockers but any medium confidence,
  - `verified` otherwise;
- sets `publishable = status === 'verified' || status === 'provisional'`.

`calibrationReleaseGate(claims, options)` (226-262) returns `ok: true` for any
publishable report, including `provisional`, without requiring
`acceptProvisional`. The option only rescues a *blocked* report whose only
blockers are low-confidence ones, converting it to `provisional-accepted`.

## Is the report consumed by a decision?

In `buildCalibrationRelease`, yes: `catalogGate.ok` is part of `ok` and the
script exit code. It is not consumed by `validityReleaseReport`: the V8 evidence
written by `--evidence-out` contains only `metrics/documented/accepted/
rejected/acceptanceGate` (calibration-report.ts:1390-1406).
