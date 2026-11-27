# Findings and fixes — Swine/pork farmer

Severity-ranked, re-derived from current source. Regression scenarios are proposed, not executed.
Evidence is **source-verified** unless labelled otherwise.

| ID | Severity | Stage | Grounded finding | Exact current source path / symbol | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| F13-01 | Low | 3 | The published FCR helper `feedForGainKg` has no live caller. Ration completeness, heat intake and bunk space are consumed by `manageLivestockHusbandry`, and `weightAtAgeKg` drives cohort growth, so the advertised gain-to-feed figure never changes feed draw or settlement. | src/farmbench/engine/calibrated-livestock.ts#feedForGainKg; re-export src/farmbench/engine/livestock.ts:5; live growth src/farmbench/engine/livestock-cohorts.ts#weightAtAgeKg | Either consume `feedForGainKg` in the live cohort/detail growth tick when converting gain to feed draw, or remove the public re-export and label it advisory in the domain documentation. | Feed a growing swine cohort to market weight; assert feed draw equals `feedForGainKg(gain)` within rounding and that gain reaches the catalog market weight in-window. | Pass a negative/non-finite gain to the helper; assert it is never invoked on the live path and no inventory or ledger mutation occurs. |

## Re-statused prior findings

- **F13-01 — STILL OPEN.** `feedForGainKg` is defined in `calibrated-livestock.ts:96` and re-exported by `livestock.ts:5`, but a repository-wide symbol search finds no handler/tick caller; growth uses `weightAtAgeKg` and cohort math instead.
