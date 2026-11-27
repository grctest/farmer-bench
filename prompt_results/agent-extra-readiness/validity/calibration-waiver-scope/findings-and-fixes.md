# Findings and fixes — calibration-waiver-scope farmer

Severity ordered. Runtime probes via Node 26 (`/tmp/opencode/fb-probe-calibration.mjs`), raw output in `evidence/probe-log.md`. `bun` absent — see blocker.

## F-04-01 (HIGH) — `deviationReviewFor` ignores `sourceId` and `sourceVersion`

**Source-verified chain.** `CalibrationDeviationReview` (`src/farmbench/validity/calibration.ts:1391-1407`) declares scope metadata: `bandId`, `sourceId`, optional `sourceVersion`, `observedMin`, `observedMax`, `expiresOn`. `deviationReviewFor` (`:1494-1520`) checks only `review.bandId === result.id` (`:1501`), the observed range (`:1502-1513`) and `expiresOn < asOf` (`:1514-1516`). It never reads `review.sourceId` or `review.sourceVersion`, and the `result` parameter is typed `Pick<CalibrationBandResult,'id'|'observed'>` (`:1495`) so it cannot compare them. The doc `lat.md/validity.md#Calibration and performance` says waivers are "scoped and expire" through these constants.

**Runtime-probed.** Using the real band `corn-gdd-to-maturity` and its real review:
- `probe.wrongSourceVersion`: review `sourceVersion:'packet-v9'` → `deviationReviewFor(...).decision = 'accept'`, gate status `'documented'`.
- `probe.wrongSourceId`: review `sourceId:'some-other-source'` → `'accept'`, gate `'documented'`.
- baseline review → `'accept'`, gate `'documented'` (expected).

**Agent impact.** A band can be kept green by a sign-off for a different source packet/version — a review that was never valid for the measured value — which is exactly "past scope".

**Fix.** Pass the full band result (or band + source metadata) into `deviationReviewFor` and require `review.sourceId === result.sourceId` and `review.sourceVersion === band.sourceVersion` (or the artifact's current `sourceVersion`) before accepting; return null on mismatch. Widen the parameter type to include `sourceId` and `sourceVersion`.

## F-04-02 (HIGH) — V8 evidence inherits the bad waiver and publishes

**Source-verified.** `calibrationEvidence` (`calibration.ts:1529-1579`) computes `waived = review?.decision === 'accept'` (`:1548`) and emits `{ id, withinBand:false, waived:true }` for a documented deviation. `evaluateCalibration` (`gates.ts:476-497`) fails metrics only when `!withinBand && waived !== true`; a `waived:true` metric passes. `buildCalibrationRelease` writes those metrics to V8 evidence (`scripts/calibration-report.ts:1102-1105`, `1177-1190`).

**Runtime-probed.** `probe.evidenceWaived` with a wrong-sourceVersion review → `[{"id":"corn-gdd-to-maturity","withinBand":false,"waived":true,"decision":"accept"}]` — the gate would pass.

**Agent impact.** The downstream publication gate cannot catch the scope bug because the bad review is laundered into a valid-looking waiver.

**Fix.** Fix F-04-01; additionally include the review's scope metadata in the V8 metric so the gate can validate it independently.

## F-04-03 (MEDIUM) — as-of date is hardcoded and not passed by the release report

`CALIBRATION_REVIEW_AS_OF = '2026-11-14'` (`calibration.ts:1485`) is the default `asOf` for `deviationReviewFor` (`:1497`) and `calibrationAcceptanceGate` (`:1336`). `buildCalibrationRelease` calls `calibrationAcceptanceGate(acceptanceResults)` with no `asOf` (`scripts/calibration-report.ts:1101`) and `calibrationEvidence` with no `asOf` parameter at all (`:1102-1105`; `:1529-1531` has no asOf). A review expiring after 2026-11-14 but before the actual release date would still be honoured. Fix: thread the release/artifact date through both functions and require it explicitly in the release CLI.

## F-04-04 (INFO/NON-FINDING) — range and expiry checks work

**Runtime-probed.** `probe.expired` (expiresOn `2020-01-01`, asOf `2026-11-27`) → `review:null`, gate `'blocked'`. `probe.outOfRange` (observed `99999`) → `review:null`, gate `'blocked'`. `probe.bandEval` on the real band with observed 1425 → disposition `'documented'`, confirming band evaluation reaches the waiver path. No fix needed for those checks.

## Blocker / non-findings

`bun` not installed. `bun run calibration:report`, `bun run farmbench smoke --seed 1`, and `bun test tests/unit/validity/*calibration*` were **not** run. The probes are direct calls to the real exported functions under Node 26 with constructed review copies; no repo band or review constant was modified.
