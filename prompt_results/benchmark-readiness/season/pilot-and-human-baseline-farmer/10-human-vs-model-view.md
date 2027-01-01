# 10. Human-vs-model view

## Contract
`buildHumanVsModelComparisonView` stays advisory (`ranked: false`, `comparableDimensions: ['labelled-only']`) and lists unmatched scenarios instead of comparing them (`lat.md/season-workflows.md#Pilots and human baselines`).

## Evidence
- Code: returns `advisory: true`, `ranked: false`, `comparableDimensions: ['labelled-only']`, keyed by scenario id; model rows whose scenario id is not in the human report are collected into `unmatchedScenarioIds`.
- Code: `modelScenarioRowFromResultRecord` requires a caller-supplied `scenarioId` and rejects non-rankable records; no scenario is inferred from run ids.
- Probe: `compare: {"advisory":true,"ranked":false,"dims":["labelled-only"],"unmatched":[]}`.

## What works
- The comparison is advisory and cannot rank models; unmatched scenarios are listed.

## Gaps
- `modelRowsExclusionBasis` is always `'rejected-at-ingest'` for builder-produced reports (see stage 8).
- The view compares a human `medianScorePct` against a model `medianTerminalNavCents` in one object; the units differ and the view is labelled advisory, which is intended but easy to misread.

## Fix
- None required; consider renaming the model field to make the different unit explicit.

