# Stage 4 — Scope validation

The lookup must check the review range and sourceVersion against the band.

## What works

`deviationReviewFor` checks `review.bandId !== result.id`, `review.sourceId !== result.sourceId`, `review.sourceVersion !== CALIBRATION_REVIEW_SOURCE_VERSION`, and `observedMin/observedMax` bounds (`calibration.ts:1502-1522`). `[runtime-probed]` out-of-range and wrong-source reviews returned `null`; a sourceVersion mismatch added in `d65e9624` is live.

## What is broken or missing for an AI agent

No open defect in scope validation itself.

## How to fix it

Keep as-is; add the single-pass refactor from stage 3 so scope semantics have one implementation.

## Evidence

[runtime-probed] harness `waiver.outOfRange=true`, `waiver.wrongSourceVersion=true`. [source-verified] `calibration.ts:1496-1529`. [committed-artifact] `d65e9624` (2026-11-28).
