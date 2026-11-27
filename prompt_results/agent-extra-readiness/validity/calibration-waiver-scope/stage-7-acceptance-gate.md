# Stage 7 — Acceptance gate

**Verdict: FAIL downstream.** The aggregate gate and V8 evidence both accept the mis-scoped waiver.

**Doc intent.** Prompt: "trace the aggregate acceptance decision; is any improperly waived band rejected?" Doc: `calibrationAcceptanceGate` "turns band dispositions into a publish decision" and `calibrationEvidence` keeps physics truth (`withinBand`) separate from governance overlay (`waived`).

**Source-verified.** `calibrationAcceptanceGate` (`src/farmbench/validity/calibration.ts:1333-1380`) blocks missing/unusable observations (`:1339-1353`) and documented deviations without an `accept` review (`:1354-1370`), but delegates the scope decision entirely to `deviationReviewFor` (`:1359`). `calibrationEvidence` (`:1529-1579`) sets `waived = review?.decision === 'accept'` (`:1548`). `evaluateCalibration` (`gates.ts:476-497`) passes metrics with `waived:true` even when `withinBand:false`. `buildCalibrationRelease` (`scripts/calibration-report.ts:1101-1105,1142-1150`) ANDs the acceptance gate into `ok`.

**Runtime-probed.** `probe.wrongSourceVersion` gate status `'documented'` (i.e. accepted with a waiver); `probe.evidenceWaived` emitted `[{"id":"corn-gdd-to-maturity","withinBand":false,"waived":true,"decision":"accept"}]`. So V8 would pass on the bad review.

**Agent impact.** No layer of the acceptance path independently re-checks scope; fixing only `deviationReviewFor` is necessary and sufficient for both.

**Fix.** F-04-01 plus include review scope metadata in V8 metrics (F-04-02).
