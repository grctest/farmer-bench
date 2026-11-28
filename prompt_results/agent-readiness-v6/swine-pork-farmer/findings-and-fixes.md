# Findings and fixes — Swine/pork farmer

**Re-run metadata:** Re-derived from current source at commit `b22a8a34` (2026-11-28). The prior v6 table (commit `265dcc16`) was re-verified symbol-by-symbol; no open finding was resolved by the intervening commits. Regression scenarios are **proposed, not executed**. Evidence is **source-verified** unless labelled otherwise.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| F13-01 | Low | 3 | The published FCR helper `feedForGainKg` has no live caller. A repository-wide symbol search finds only its definition and re-export; ration completeness, heat intake and bunk space are consumed by `manageLivestockHusbandry`, and `weightAtAgeKg` drives cohort growth, so the advertised gain-to-feed figure never changes feed draw or settlement. | src/farmbench/engine/calibrated-livestock.ts#feedForGainKg:96; re-export src/farmbench/engine/livestock.ts:5; live growth src/farmbench/engine/livestock-cohorts.ts#weightAtAgeKg | source-verified | Either consume `feedForGainKg` in the live cohort/detail growth tick when converting gain to feed draw, or remove the public re-export and label it advisory in the domain documentation. | Feed a growing swine cohort to market weight; assert feed draw equals `feedForGainKg(gain)` within rounding and that gain reaches catalog market weight in-window. | Pass a negative/non-finite gain; assert the helper is never invoked on the live path and no inventory or ledger mutation occurs. |

## Re-statused prior findings

- **F13-01 — STILL OPEN (source-verified).** `feedForGainKg` is defined in `calibrated-livestock.ts:96` and re-exported by `livestock.ts:5`, with no handler/tick caller in current source. The recent `livestock.ts` change (drought routing at line 351) does not touch it.

## Now-fixed items (resolved since earlier audits, re-verified current)

- None newly fixed in this re-run window. The single current finding remains open. **source-verified.**
