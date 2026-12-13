# Findings and fixes - calibration waiver scope

All findings are **source-verified** static traces with live-caller chains. No runtime probe was run.

Summary: 0 Critical, 1 High, 4 Medium, 2 Low.

## High

### CW-01 - V8 trusts caller-supplied `waived` booleans; review scope is bypassed on the public path

- **Where:** `src/farmbench/validity/evidence.ts#parseCalibrationEvidence` (`:536-562`, copies `waived: true` from JSON) -> `src/farmbench/validity/gates.ts#evaluateCalibration` (`:906-927`, accepts `waived === true`) <- `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` (`:62-71`) <- `src/farmbench/cli.ts:273-307` (`farmbench validity|publish <evidence.json>`).
- **Why:** the scoped-review enforcement lives in `src/farmbench/validity/calibration.ts#deviationReviewFor` (`:1578-1616`) and `#calibrationAcceptanceGate` (`:1409-1470`), but the V8 path never calls either. Any hand-written evidence file with `{id, withinBand: false, waived: true}` passes V8 without a review, range, version or expiry.
- **Fix:** make `parseCalibrationEvidence` reject `waived: true` unless the evidence also carries a matching acceptance-gate record (`ok: true`, band id in `accepted`, review scope), or have `evaluateCalibration` call `deviationReviewFor` itself.
- **Positive regression scenario:** a waived metric with no matching review fails V8.
- **Negative regression scenario:** a metric waived by an in-scope, unexpired review passes.

## Medium

### CW-02 - Expiry is evaluated against a hardcoded past date

- **Where:** `src/farmbench/validity/calibration.ts:1412,1567,1581` (`asOf = CALIBRATION_REVIEW_AS_OF = '2026-11-14'`); production callers at `scripts/calibration-report.ts:1310-1314` pass no date; `calibrationEvidence` (`:1660,1682,1689`) never passes one.
- **Why:** an expired review keeps a band green until someone changes the constant. The environment date (2026-12-12) is already later than the constant.
- **Fix:** pass the report generation date (deterministically recorded in the artifact) or the current date; keep the constant as a test default only.
- **Positive regression scenario:** a review expiring 2026-12-01 blocks a report generated 2026-12-12.
- **Negative regression scenario:** a review expiring 2027-12-31 passes.

### CW-03 - `sourceVersion` is checked against a global constant, not the band's source edition

- **Where:** `src/farmbench/validity/calibration.ts:1569` (`CALIBRATION_REVIEW_SOURCE_VERSION = 'packet-v1'`), `:1586-1590` (comparison); `SourceRecord.edition` exists at `src/farmbench/catalog/source-register.ts:34-35` but is never consulted; `CalibrationBand` (`calibration.ts:243-257`) has no version field.
- **Why:** a waiver signed for `packet-v1` still applies after the band's source is revised, because the band carries no version to compare. The "wrong-sourceVersion" probe only catches a review that disagrees with the global constant.
- **Fix:** add `sourceVersion` to `CalibrationBand` (or read `SourceRecord.edition`) and require the review version to equal it; fail closed when the band has no version.
- **Positive regression scenario:** a band moved to `packet-v2` rejects the `packet-v1` review.
- **Negative regression scenario:** a matching version still waives.

### CW-04 - Scope fields are optional, so omission yields an unbounded, never-expiring waiver

- **Where:** `src/farmbench/validity/calibration.ts#CalibrationDeviationReview` (`:1473-1490`, `sourceVersion?`, `observedMin?`, `observedMax?`, `expiresOn?`) and `#deviationReviewFor` (`:1586-1611`, absent fields skip the check).
- **Why:** a review with only `bandId`, `sourceId` and `decision: 'accept'` waives any observation forever. No validator rejects reversed ranges, malformed dates or missing scope (unlike `assertCalibrationBlockerRegistry`, `:336-385`).
- **Fix:** require range and expiry for an accept decision (or reject scope-less accepts) and add `assertCalibrationDeviationReviews`.
- **Positive regression scenario:** a scope-less accept review is rejected at startup.
- **Negative regression scenario:** the five committed reviews validate.

### CW-05 - The acceptance gate does not constrain the V8 publication decision

- **Where:** `src/farmbench/validity/calibration.ts#calibrationAcceptanceGate` (`:1409-1470`) <- `scripts/calibration-report.ts:1310` only; `src/farmbench/validity/publish-gate.ts` (`:93-126`, `calibrationBlockers` surfaced but not in `allowed`).
- **Why:** the aggregate acceptance decision (which correctly rejects unreviewed deviations) is separated from the gate that publishes. `evaluateCalibration` can pass while `calibrationAcceptanceGate` is blocked.
- **Fix:** carry `acceptanceGate.ok` (and blockers) into the V8 evidence and require it in `evaluateCalibration`; or make it part of `allowed`.
- **Positive regression scenario:** blocked acceptance fails publication.
- **Negative regression scenario:** accepted evidence passes.

## Low

### CW-06 - Calibration surface is not exposed through the public API or CLI

- **Where:** `src/farmbench/public/ops-validity.ts:17-27` exports only blocker helpers; `src/farmbench/cli.ts:20-67` has no calibration command; the only entry is `bun run calibration:report`.
- **Why:** an agent cannot discover or invoke band evaluation through the tool surface, only through package scripts.
- **Fix:** export a read-only calibration status accessor and/or add `farmbench calibration report`.
- **Positive regression scenario:** `farmbench calibration report --help` resolves.
- **Negative regression scenario:** existing script output is unchanged.

### CW-07 - A blocked calibration report still writes the V8 evidence artifact

- **Where:** `scripts/calibration-report.ts:1387-1408` writes `--evidence-out` before the `!release.ok` exit at `:1442-1448`.
- **Why:** a later command can consume a V8 file produced by a failed acceptance gate.
- **Fix:** write the artifact only on success, or include `acceptanceGate.ok` and reject it on parse.
- **Positive regression scenario:** a blocked report leaves no evidence file.
- **Negative regression scenario:** a passing report writes it.
