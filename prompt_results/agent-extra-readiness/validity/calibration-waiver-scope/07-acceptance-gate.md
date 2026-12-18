# Stage 7 — Acceptance gate (re-audit)

Question: trace the aggregate acceptance decision; is any improperly waived
band rejected?

**Runtime not re-probed (operator constraint).** The traces below are static
reads of the current source.

## What the docs promise

`lat.md/validity.md` (line 25): `#calibrationAcceptanceGate` turns band
dispositions into a publish decision, and (line 11) a band held open by
`#CALIBRATION_ACCEPTANCE_BLOCKERS` fails even when its metric claims a pass.
`lat.md/validity-evidence.md` (line 100) says blocker rows are surfaced on the
publication result "without consulting them in `allowed`".

## Trace of `#calibrationAcceptanceGate` (calibration.ts:1416–1485)

1. Inputs: `results`, `reviews = CALIBRATION_DEVIATION_REVIEWS`, `asOf = UTC
   today` (`#calibrationReviewAsOf`).
2. Reconcile the blocker registry: `#calibrationBlockerReconciliation(results)`
   (calibration.ts:1634–1652) splits registered / unregistered / stale by
   `!result.withinBand`.
3. Missing or unit-mismatched observations → immediate `blocked`
   (1425–1443).
4. Every `documented` result must have
   `deviationReviewFor(...).decision === 'accept'`, else
   `${id}: unreviewed out-of-band deviation` (1448–1453).
5. Registered blockers that are observed out-of-band and not already blocked
   become `${bandId}: registry blocker is still open` (1454–1460).
6. `ok` only when no blockers remain; `status` becomes `documented` when some
   deviation was accepted (1474–1485).

Live caller: `scripts/calibration-report.ts#buildCalibrationRelease`
(calibration-report.ts:1310), whose `ok` is part of `release.ok`
(calibration-report.ts:1351–1359) and therefore of the script's exit code
(1442–1446).

## Trace of the V8 gate (gates.ts:1008–1069)

Independent of steps 3–6 above:

- one metric per band, no duplicates, no unknown ids (1011–1022);
- any metric whose id is in `#CALIBRATION_ACCEPTANCE_BLOCKERS` is a problem
  regardless of `withinBand`/`waived` (1023–1032);
- `!withinBand && waived !== true` is a failure (1033–1038);
- the V8 dispatch (`#evaluateValidityGates`, gates.ts:554–559) calls
  `evaluateCalibration(evidence.v8.metrics)` with **no verifier argument**, and
  `ValidityVerifiers` (gates.ts:131–162) has no `verifyCalibration` hook.

## Answer

- **An improperly waived band is rejected by the producer**: a documented band
  without a scoped accept review blocks, and registry blockers block.
- **It is not rejected by the V8 consumer on its own**: V8 sees only
  `{id, withinBand, waived}` (gates.ts#CalibrationMetricEvidence, lines
  208–214) and cannot tell a scoped waiver from a forged boolean (F1). The only
  backstop is the blocker id list, which covers three bands, not the waiver
  scope.
- The two layers also disagree about what "blocker observed" means
  (`!withinBand` in the reconciliation vs any metric id in V8) (F8).
- While the three deliberate blockers are registered, V8 can never pass
  (gates.ts:1023–1032), so `release.ts` always stops at the calibration step
  before V8 is consumed (F10).

## What works

- The producer's decision is fail-closed and reused by the V8 evidence
  (`#calibrationEvidence` shares `#deviationReviewFor`).
- The blocker registry cannot be waived by a band review.

## What is broken or missing

- No recomputation at V8 (F1).
- Blocker reconciliation semantics disagree with V8 (F8).
- Published blockers are advisory at the publication gate (F9).
- No green end-to-end path exists to exercise the gate (F10).
- `#normalizeEvidenceBase` drops blockers from `--base` evidence (F11).

## How to fix

Add `#verifyCalibration` to V8 (F1), share one blocker predicate (F8), decide
whether blockers are advisory or enforcing (F9), and restructure the release
step so V8 is reachable while the acceptance section is red (F10).

## Stage verdict

| Check | Result |
| --- | --- |
| Exposed | No |
| Reachable | Yes — `buildCalibrationRelease`, and V8 via `validity-gates` |
| Functional | Producer fails closed; V8 trusts waivers |
