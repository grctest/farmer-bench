# Stage 4 — Band report

**Verdict: PASS.** The band-acceptance path produces an independent verdict from a different input source.

**Doc intent.** Prompt: "trace the band-acceptance path; does it produce an independent release verdict?"

**Source-verified.** `evaluateCalibrationBands(CALIBRATION_BANDS, buildDefaultCalibrationObservations(root))` (`scripts/calibration-report.ts:1097-1100`) → `calibrationAcceptanceGate(acceptanceResults)` (`:1101`) → `{ ok, status: 'pass'|'documented'|'blocked', reason, blockers }` (`src/farmbench/validity/calibration.ts:301-306,1333-1380`). `calibrationEvidence` (`:1529-1579`) converts band results into V8 metrics. This path is independent of `collectCalibrationClaims` and `buildCalibrationReport`. Note its own waiver-scope defect is audited in `../calibration-waiver-scope` (wrong `sourceVersion` still accepted).

**Runtime-probed.** `probe.bandEval` on `corn-gdd-to-maturity` with observed 1425 → `'documented'`; gate accepted it with the real review (sibling probe log). No full report run (bun absent).

**Agent impact.** Independence is real; reconciliation with the registry path is missing (F-05-02).

**Fix.** Cross-validate claim verdicts against band verdicts by `sourceId`/`testId`.
