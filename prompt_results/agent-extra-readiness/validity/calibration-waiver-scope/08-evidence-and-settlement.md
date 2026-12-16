# Stage 8 - Evidence and settlement

## Does a fixed-seed 365-day year produce observable evidence that waivers respect scope?

**Only through the calibration script, not the season run (source-verified).**

- The band observations come from `buildDefaultCalibrationObservations`, which
  mixes the checked-in operator evidence file with computed values
  (calibration-report.ts:454+; `lat.md/validity.md` lines 27-29). They are not
  produced by a 365-day farm run.
- The resulting verdict is printed as `acceptanceGate`, `acceptanceDeviations`
  and `deviationReviews` in the calibration report, and the `--evidence-out`
  file carries `v8.metrics` with `waived` flags. That file is exactly what
  `validity:gates --collect --calibration-evidence` consumes
  (release.ts:137-157).
- Three bands are intentionally red and machine-readable: `market-analyst-accuracy`
  and `market-analyst-bias` are `missing-observation`; `waterlogging-onset` is
  an `unreviewed-deviation` (`lat.md/validity.md#Machine-readable acceptance
  blockers`). Their rows are surfaced by `PublicationGateResult.calibrationBlockers`
  but are not consulted in `allowed` (publish-gate.ts:119-122; gates.ts stays
  the decision).

## Settlement

A waiver changes no farm state and no cash. Its only effect is the V8 gate and
the calibration report exit code. The scope logic is enforced on the script
path and bypassable on the evidence-file path.
