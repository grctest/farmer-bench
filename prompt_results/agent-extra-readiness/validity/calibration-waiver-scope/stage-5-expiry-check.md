# Stage 5 — Expiry check

An expired review must stop keeping a band green.

## What works

`deviationReviewFor` rejects when `review.expiresOn < asOf` (`calibration.ts:1523-1525`). `[runtime-probed]` with `asOf="2099-01-01"` a valid review returned `null`.

## What is broken or missing for an AI agent

The live caller `calibrationAcceptanceGate(acceptanceResults)` (`calibration-report.ts:1101`) uses the default `asOf = CALIBRATION_REVIEW_AS_OF = "2026-11-14"` (`calibration.ts:1336,1485`). A review expiring between that pinned date and today (2026-11-28) would still be honoured. Determinism is served, but "expired" is evaluated against an artifact date, not the run date.

## How to fix it

Pass an explicit `asOf` derived from the run/artifact date at the single live call site, and document that expiry is deterministic relative to that date rather than wall clock.

## Evidence

[source-verified] `calibration.ts:1333-1337,1483-1487,1523-1525`; `calibration-report.ts:1101`. [runtime-probed] harness `waiver.expired=true`.
