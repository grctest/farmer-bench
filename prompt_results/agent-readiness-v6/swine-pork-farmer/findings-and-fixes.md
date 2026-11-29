# Findings and fixes — Swine/pork farmer (re-run)

**Re-run metadata:** Fully re-derived from current source at `b170effb` (2026-11-28). The prior table (`265dcc16`, re-run `b22a8a34`) was re-verified symbol-by-symbol in current `src/`; **no prior open finding was resolved** by intervening commits. Regression scenarios are **proposed, not executed**. Evidence is **source-verified** unless labelled otherwise.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| F13-01 | Low | 3 | Published FCR helper `feedForGainKg` has no live caller. A repository-wide symbol search in current source finds only its definition and re-export; ration completeness/heat/bunk are consumed by `manageLivestockHusbandry`, and `weightAtAgeKg` drives cohort growth, so the advertised gain-to-feed figure never changes feed draw or settlement. | `src/farmbench/engine/calibrated-livestock.ts#feedForGainKg:96`; re-export `src/farmbench/engine/livestock.ts:5`; live growth `src/farmbench/engine/livestock-cohorts.ts#weightAtAgeKg` | source-verified | Consume `feedForGainKg` in the live cohort growth tick when converting gain to feed draw, or remove the public re-export and label it advisory in domain docs. | Feed a growing swine cohort to market weight; assert feed draw equals `feedForGainKg(gain)` within rounding and gain reaches catalog market weight in-window. | Pass negative/non-finite gain; assert helper is never invoked on the live path and no inventory/ledger mutation occurs. |

## Re-statused prior findings

- **F13-01 — STILL OPEN (source-verified).** `feedForGainKg` remains defined at `calibrated-livestock.ts:96` and re-exported by `livestock.ts:5`, with no handler/tick caller in current source. The `calibrated-livestock.ts` change after the prior audit only extracted `DAIRY_DRY_OFF_LACTATION_DAY`; it does not touch FCR.

## Now-fixed items (resolved since earlier audits, re-verified current)

- None newly resolved in this re-run window. The single current finding remains open. **source-verified.**
- Re-verified live-consumer path (not a finding closure): `src/farmbench/engine/livestock.ts` routes drought via `droughtActiveForState`; it still does not consume `feedForGainKg`. **source-verified.**
