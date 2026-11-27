# Stage 4 — Scope validation

**Verdict: FAIL — central finding.** The review's range and expiry are checked; its `sourceVersion` and `sourceId` are not.

**Doc intent.** Prompt: "does the lookup check the review's range and sourceVersion against the band?" `CalibrationDeviationReview` explicitly stores `sourceVersion` as "Source packet/version the sign-off applies to (scope binding)" (`calibration.ts:1398-1399`) and `sourceId` (`:1393`).

**Source-verified.** `deviationReviewFor` (`:1494-1520`) accepts `Pick<CalibrationBandResult,'id'|'observed'>` (`:1495`), so it structurally cannot compare the band's `sourceId` or a source version. The five real reviews at `:1410-1481` all carry `sourceVersion:'packet-v1'` and matching `sourceId`, but nothing enforces the match at lookup time. `calibrationAcceptanceGate` (`:1333-1380`) calls `deviationReviewFor(result, reviews, asOf)?.decision !== 'accept'` (`:1359`) and therefore inherits the bad match. `calibrationEvidence` (`:1529-1579`) likewise.

**Runtime-probed.** With the real band `corn-gdd-to-maturity` and observed 1425:
- review `sourceVersion:'packet-v9'` → gate status `'documented'` (wrong version still green);
- review `sourceId:'some-other-source'` → gate status `'documented'` (wrong source still green).

**Agent impact.** A deviation review can keep a band green past its scope — exactly the failure mode this audit targets.

**Fix.** Require `review.sourceId === result.sourceId` and a matching `sourceVersion` (band or artifact-supplied), returning `null` otherwise; widen the lookup parameter type to carry source metadata (F-04-01).
