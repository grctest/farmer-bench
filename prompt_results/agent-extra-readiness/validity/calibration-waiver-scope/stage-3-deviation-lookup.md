# Stage 3 — Deviation lookup

Trace how a deviation review is found for an out-of-range band.

## What works

`calibrationAcceptanceGate` (`calibration.ts:1333-1380`) filters `disposition === "documented"` and calls `deviationReviewFor(result, reviews, asOf)` for each; a non-`accept` decision becomes a blocker. `deviationReviewFor` (`:1496-1529`) finds the first review matching band id, source id, source version, observed range and expiry.

## What is broken or missing for an AI agent

Reviews are keyed by band id and source id, but `calibrationEvidence` (`:1538-1588`) recomputes the lookup independently in three separate filters — duplicated logic that can drift if scope rules change.

## How to fix it

Factor the three `deviationReviewFor` calls in `calibrationEvidence` into one pass that builds both the metrics and the accepted/rejected lists from a single lookup result.

## Evidence

[source-verified] `calibration.ts:1354-1362,1552-1587`; caller `calibration-report.ts:1101-1105`.
