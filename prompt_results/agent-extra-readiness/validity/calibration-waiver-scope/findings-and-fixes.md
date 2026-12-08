# Findings and fixes - calibration waiver scope

Ranked Critical / High / Medium / Low. No Critical findings. Evidence classes as labelled. No dispatcher probe was authorized.

## F-04-01 - Publication V8 trusts `waived` booleans and never checks review scope

- **Severity:** High
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/validity/gates.ts#evaluateCalibration` (`gates.ts:906-927`), `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` (`publish-gate.ts:62-66`), `src/farmbench/validity/calibration.ts#deviationReviewFor` (`calibration.ts:1578`), `#calibrationAcceptanceGate` (`calibration.ts:1409`).
- **Why:** V8 receives `{id, withinBand, waived}` from a JSON evidence file and passes an out-of-band metric whenever `waived === true`. It never calls `deviationReviewFor`, `evaluateCalibrationBands` or `calibrationAcceptanceGate`, so it cannot tell a genuinely scoped accept review from a hand-edited `waived: true`. The scope logic is live only in `scripts/calibration-report.ts`, a separate step; `farmbench publish --evidence` can be run directly on a crafted artifact. The release workflow is mitigated because `calibration-report` exits nonzero on a bad gate (`scripts/calibration-report.ts:1442-1447`) before publish, but the public publication path is not.
- **Exact fix:** add a `verifyCalibration` verifier that recomputes band results and runs `calibrationAcceptanceGate`, and have `evaluateCalibration` require it on the publication path (fail closed when absent), exactly as V1/V3 do for their verifiers.
- **Positive regression:** an artifact with `waived: true` for an out-of-range band whose review is expired/out-of-range/wrong-version must fail V8.
- **Negative regression:** a genuinely scoped, unexpired accept review must still pass V8.
- **Re-verified:** `evaluateCalibration` passes any metric with `!withinBand && waived === true` and never consults review scope (`gates.ts:906-927`); `evaluatePublicationGate` does not call `calibrationAcceptanceGate`/`deviationReviewFor` (`publish-gate.ts:62-80`); the production verifier set has no calibration verifier (`production-verifiers.ts:98-113`) (source-verified). Fix is valid; preserve the documented `documented !== pass` contract so an unreviewed deviation still fails.

## F-04-02 - Expiry is evaluated against a pinned constant date, not today

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/validity/calibration.ts#CALIBRATION_REVIEW_AS_OF` (`calibration.ts:1567`), `#deviationReviewFor` (`1578-1611`), `#calibrationAcceptanceGate` (`1409-1414`), `#calibrationEvidence` (`1641-1661`).
- **Why:** the default `asOf` is `2026-11-14`. Production callers (`calibrationAcceptanceGate`, `calibrationEvidence`) use the default, so a review that expires after that date but before the real evaluation date is still treated as valid. Today is 2026-12-07 in this environment, already past the pinned date.
- **Exact fix:** default `asOf` to the current ISO date (or require callers to pass it explicitly and thread the artifact date through), and record the evaluated date in the gate result.
- **Positive regression:** a review expiring 2026-11-20 is rejected on 2026-12-07.
- **Negative regression:** a review expiring 2027-12-31 still accepts.
- **Re-verified:** `CALIBRATION_REVIEW_AS_OF = '2026-11-14'` (`calibration.ts:1567`) is the default `asOf` in `deviationReviewFor` (`:1581`), `calibrationAcceptanceGate` (`:1412`) and every `calibrationEvidence` call (`:1660, 1682, 1689`) (source-verified). Fix is valid; threading an explicit artifact date preserves determinism better than reading the wall clock inside the gate.

## F-04-03 - Version/range scope is optional per review and version is a global constant

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/validity/calibration.ts#CalibrationDeviationReview` (`calibration.ts:1473-1489`), `#CALIBRATION_REVIEW_SOURCE_VERSION` (`1569`), `#deviationReviewFor` (`1584-1608`).
- **Why:** the predicate skips the version check when `review.sourceVersion` is undefined and skips range checks when `observedMin`/`observedMax` are undefined, so an unscoped review covers every observation of that band/source. When present, `sourceVersion` is compared to one global constant rather than the version of the source the band belongs to.
- **Exact fix:** require `sourceVersion`, `observedMin`, `observedMax` and `expiresOn` on every accept review (type-level required, or reject in `deviationReviewFor`), and compare against the band's source version from the source register.
- **Positive regression:** a review without `sourceVersion` no longer waives.
- **Negative regression:** the five committed reviews gain explicit scope fields and keep their current decisions.
- **Re-verified:** scope fields are optional (`calibration.ts:1480-1486`); the predicate skips the version check when absent and compares only to the global `CALIBRATION_REVIEW_SOURCE_VERSION` (`:1569, 1587-1592`); range checks are skipped when `observedMin`/`observedMax` are absent (`:1593-1604`) (source-verified). All five committed reviews already carry `sourceVersion: 'packet-v1'`, `observedMin`/`observedMax` and `expiresOn` (`:1494-1563`), so making them required changes no committed review.

## F-04-04 [SUPERSEDED by F-04-01] - Scope-enforcing helpers are not on the publication path

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/validity/calibration.ts#evaluateCalibrationBands` (`calibration.ts:1357`), `#calibrationAcceptanceGate` (`1409`); only non-test caller `scripts/calibration-report.ts` (`1306`, `1310`).
- **Why:** the functions that can actually reject a bad waiver are called only by the calibration report script. The validity/publication gate consumes their precomputed output as booleans, so the enforcing code is off the path the prompt targets. This is the structural cause of F-04-01.
- **Exact fix:** call the gate from the publication verifier (see F-04-01) or from `evaluatePublicationGate` before V8, and fail closed if the acceptance result is absent.
- **Positive regression:** publication refuses when the acceptance gate is blocked.
- **Negative regression:** an accepted, in-scope review publishes.
- **Superseded:** same root cause and same fix as F-04-01 (add the acceptance gate to the publication verifier); kept for its structural framing, not as a separate ticket. `evaluateCalibrationBands` is at `calibration.ts:1357` and the only non-test callers of it and `calibrationAcceptanceGate` are `scripts/calibration-report.ts:1306, 1310` (source-verified).

## F-04-05 - Band definitions are not consulted by the publication gate

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/validity/calibration.ts#CALIBRATION_BANDS` (`calibration.ts:397-1231`), `gates.ts#evaluateCalibration` (`906-927`).
- **Why:** V8 never sees band bounds; it sees only the metric's precomputed `withinBand`. A wrong band definition cannot be detected at publication, only at report time.
- **Exact fix:** include band bounds/tolerances in the V8 evidence and recompute `withinBand` in the verifier.
- **Positive regression:** a metric claiming in-band while outside the published bounds fails.
- **Negative regression:** genuine in-band metrics pass.
- **Re-verified:** `CALIBRATION_BANDS` spans `calibration.ts:397-1231`; `evaluateCalibration` sees only precomputed `{id, withinBand, waived}` (`gates.ts:906-927`) (source-verified). Fix is valid but overlaps F-04-01's verifier work; implement both in one verifier to avoid two authorities.

## F-04-06 - The V8 artifact's `waived` flags inherit the pinned-date expiry weakness

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `scripts/calibration-report.ts` evidence export (`1387-1407`), `src/farmbench/validity/calibration.ts#calibrationEvidence` (`1657-1669`).
- **Why:** `calibrationEvidence` computes `waived` via the default `deviationReviewFor` call, so the exported artifact bakes in the pinned-date decision. Downstream V8 cannot re-check expiry even if it wanted to.
- **Exact fix:** record the review scope and the `asOf` date in the artifact so V8 can re-evaluate, instead of only the boolean.
- **Positive regression:** artifact includes `asOf` and review metadata.
- **Negative regression:** existing consumers ignore the additive fields.
- **Re-verified:** the artifact's `waived` is computed by `deviationReviewFor(result, reviews)` with the pinned default (`calibration.ts:1657-1669`) and written by `scripts/calibration-report.ts:1387-1407` (source-verified). Fix is valid and is a prerequisite for F-04-01's verifier to re-check expiry instead of trusting the boolean.

## Summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 3 |
| Low | 2 |

## Enhancement pass summary

| Finding | Original | Disposition | Enhanced |
| --- | --- | --- | --- |
| F-04-01 | High | Confirmed | High |
| F-04-02 | Medium | Confirmed | Medium |
| F-04-03 | Medium | Confirmed | Medium |
| F-04-04 | Medium | Superseded by F-04-01 | Medium |
| F-04-05 | Low | Confirmed | Low |
| F-04-06 | Low | Confirmed | Low |

Counts: confirmed 5, corrected 0, invalidated 0, new 0, superseded 1. All findings remain `source-verified`; no runtime was re-probed. Verdict stays **Partially functional** (1 High, 3 Medium, 2 Low).
