# 9. Generated-at provenance

## Contract
`generatedAtCallerSupplied` is recorded, and the cohort comparison stays additive (`lat.md/season-workflows.md#Pilots and human baselines`).

## Evidence
- Code: `buildHumanBaselineReport(records, generatedAt?)` sets `generatedAtCallerSupplied = generatedAt !== undefined`.
- Code: `cohortComparison` is a new field keyed by scenario id with per-cohort summaries; `cohorts`, `scenarios` and `entries` are unchanged.
- Probe: `human.callerSupplied: true`.
- Probe: comparison view also carries `generatedAtCallerSupplied: true`.

## What works
- Timestamp provenance is explicit and the comparison is additive.

## Gaps
- None.

## Fix
- None.

