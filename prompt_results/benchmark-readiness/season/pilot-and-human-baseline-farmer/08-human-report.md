# 8. Human report

## Contract
`buildHumanBaselineReport` rejects non-`human_baseline` records and derives `modelRowsExcluded` from record kinds (`lat.md/season-workflows.md#Pilots and human baselines`).

## Evidence
- Code: `buildHumanBaselineReport` throws `human baseline report accepts only human records` on any `kind !== 'human_baseline'` or unknown cohort.
- Code: `modelRowsExcluded = records.every(record => record.kind === 'human_baseline')`.
- Probe: `human.rejectNonHuman: threw: human baseline report accepts only human reco...`.
- Probe: `human.modelRowsExcluded: true`; `human.basis: rejected-at-ingest`.

## What works
- Model rows cannot enter the human anchor; the rejection is fail-closed.
- `cohorts`, `scenarios` and the additive `cohortComparison` view are populated.

## Gaps
- Because the invalid-kind check throws first, `modelRowsExcluded` is only ever `true` for a returned report (aside from hand-constructed objects); `modelRowsExclusionBasis` documents this but cannot currently observe `'derived-from-kind'` through the public builder.

## Fix
- If the "derived-from-kind" path is meant to be observable, expose a pure kind-classification helper that callers can feed mixed rows, or document that the builder rejects mixed input.

## Fix (short)
- None critical.

