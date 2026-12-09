# Findings and fixes

Ranked by severity. Evidence class source-verified unless noted.

## F09-01

- Severity: **Medium**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/strip-trials.ts:248` `stripTrialVarietyDecision`; writers `:345-354`, `:368-381`; consumer search `rg recommendedVarietyId` returns only these lines
- Why: A paid strip trial can reach a high-confidence, interval-excluding-zero variety recommendation, and it is persisted on the record and mirrored to `state.stripTrials.varietyId`, but no work-order, planting or seed-order path reads it. The purchase therefore cannot change a decision on its own; the information is a dead-end record, exactly the "advisory-only record" the lens treats as a finding.
- Re-verified: `stripTrialVarietyDecision` at `strip-trials.ts:248-273`; writes at `:350-354` and `:378-380`; `rg recommendedVarietyId src` returns only `strip-trials.ts:15,352,378,380` (source-verified). The public seam's `varietyId` is only validated for non-emptiness (`invariants-sensing-marketing-water.ts:233`), never consumed by a decision.
- Improved fix: In the planting tool (`registry-work-order-planting.ts:693-725`) and the seed-order variety selection (`tools/registry/inputs.ts:187-251`), read the single public authority `state.stripTrials` (not the internal `infoNetwork` copy) filtered by `fieldId` and `cropId`, status `complete` and a defined `varietyId`; when several completed trials match, pick deterministically (latest `completedYearIndex`, then highest `resultYieldPerAcre - resultError`). Surface it as the default only when the caller passed no explicit variety, echo `recommendedVarietyId` + `basis: 'strip_trial_high_confidence'`, and optionally reject a contradicting explicit variety with `STRIP_TRIAL_CONFLICT`.
- Positive regression scenario: after a 3-year high-confidence trial favoring variety B, the planting tool defaults to B and reports the recommendation.
- Negative regression scenario: with no completed trial, the planting tool behaves exactly as today; an explicit caller variety still wins over the default.

## F09-02

- Severity: **Low**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/strip-trials.ts:172-233` `stripTrialEstimate` vs `:287-321` `settleStripTrialRecord`
- Why: `stripTrialEstimate` recomputes each year's result live from `trialYearResult` instead of reading the frozen `settledResults`. Today both use the same function so they agree, but any later change to the RNG or formula would make the estimate the agent acts on diverge from the settled record, breaking the "settled/durable" guarantee.
- Re-verified: `stripTrialEstimate` loops `offset < trial.durationYears` and calls `trialYearResult` (`strip-trials.ts:178-182`) without consulting `trial.settledResults`; `settleStripTrialRecord` freezes the same function's output (`:292-320`) (source-verified). The proposed fix is valid as written.

## F09-03

- Severity: **Low**
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/info-value.ts:171-181` pricing.scouting
- Why: The scouting price row is built from `histories`, which only contains fields that already have scouting records. A field never scouted has no quoted cost, so the agent cannot compare scouting ROI before the first spend.
- Re-verified: `info-value.ts:171-181` still maps `histories`; `scoutingCostCents`/`scoutingOwnerHours` are sourced from `state.fields` (`:172-174`) (source-verified).
- Improved fix: Iterate `state.fields` (optionally filtered by `fieldId`) and use each field's `acres`. Do NOT feed `?? 0` into `scoutingCostCents`/`scoutingOwnerHours`: both throw `RangeError` for non-positive acres (`scouting.ts:34-38`, `:42-49`), so stale history for a sold field would crash the tool (see NEW-01). Skip history entries whose field is gone, or reuse their last known acres. The same shape applies to `pricing.trials` (`:182-187`), which can only quote trials that already exist; either accept that or add a per-acre estimate for a prospective trial.
- Positive regression scenario: an unscouted field with 100 acres shows `costCentsPerVisit: 4000` (1,500 + ceil(100×25)).
- Negative regression scenario: a scouted field still shows the same row it does today; a history entry for a sold field is skipped without throwing.

## F09-04

- Severity: **Low**
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/info-value.ts:150-154`; scorer `src/farmbench/engine/weather.ts:1792-1827`
- Why: `legacyIntervalCoverage` is fed every submission, including price. The weather-only scorer does not skip an unknown variable when no resolver list is supplied and uses `weather.precipMm > 0 ? 100 : 0` as the actual, so price interval coverage is scored against a rain indicator. This corrupts the ROI readout the agent uses to value its forecast purchases.
- Re-verified: `weather.ts:1792-1827` still resolves non-builtin variables to the precip indicator when `truthResolvers`/`verifiedVariables` are absent; `info-value.ts:150-154` passes all submissions; `info-economy.ts:1274-1276` already filters price before its legacy call (source-verified).
- Exact fix note: filtering `variable !== 'price'` is the right minimal fix because `rainProbability` intentionally uses the rain indicator; do not drop other weather variables.

## Counts

- Critical: 0
- High: 1 (NEW-01)
- Medium: 1 (F09-01)
- Low: 4 (F09-02, F09-03, F09-04, NEW-02)

## New findings (enhancement pass)

## NEW-01 - High - `get_value_of_information` throws after a scouted parcel is sold

- Severity: **High**
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/info-value.ts:171-178` pricing.scouting; throw `src/farmbench/engine/scouting.ts:34-38`; field removal `src/farmbench/tools/registry/leases.ts:1166`; persisted history `src/farmbench/engine/info-state.ts:211`
- Why: `pricing.scouting` resolves acres with `state.fields.find(...)?.acres ?? 0` and passes that to `scoutingCostCents`/`scoutingOwnerHours`, both of which throw `RangeError` on acres <= 0. Selling a parcel removes its fields (`leases.ts:1166`) but leaves the field's scouting history in `infoNetwork.scoutingHistory`, so after any scouted parcel is sold the default `get_value_of_information` call (and any call filtered to that field) throws from the handler and is classified as a harness fault. The tool is permanently unusable until the history is pruned, and a harness-fault classification can exclude the attempt from ranking.
- Exact fix: In `pricing.scouting`, skip entries whose field is no longer present, or keep the last known acreage on the history record; never pass 0 into the scouting cost helpers. Optionally prune `infoNetwork.scoutingHistory` entries when a parcel is sold, but the read-side guard is the minimal fix because old snapshots can already contain stale entries.
- Positive regression scenario: scout field F, sell F's parcel, then call `get_value_of_information` with no args - returns OK and omits F from `pricing.scouting`.
- Negative regression scenario: with all scouted fields still owned, the pricing rows are unchanged and match today's output.

## NEW-02 - Low - moisture scouting publishes a "soilWaterIndex" derived from organic matter

- Severity: **Low**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/scouting.ts:131-132` `scoutingTruth`
- Why: For `focus: 'moisture'` the truth vector carries `soilWaterIndex: Math.round((field.soil.organicMatterPct / 5) * 100) / 100` next to the genuine `soilWaterIndexWfps: soilWaterIndexFromState(field)` (water-filled pore space). The first key is organic-matter percentage divided by five, not a water index, and it is a paid, noisy value the agent may act on while believing it measures soil water.
- Exact fix: Compute `soilWaterIndex` from actual water content (e.g. `field.soil.waterMm / field.soil.fieldCapacityMm`, clamped) or delete the duplicate key and keep `soilWaterIndexWfps`; add its error profile only for keys that remain.
- Positive regression scenario: for a field at half capacity, `soilWaterIndex` (if kept) reads ~0.5 and agrees with the WFPS ordering across wetter/drier fields.
- Negative regression scenario: `soilWaterIndexWfps` and every other focus's truth vector are unchanged.

## Enhancement pass summary

- F09-01 - confirmed; fix improved (public seam, deterministic tie-break, seed-order path).
- F09-02 - confirmed; fix valid.
- F09-03 - confirmed; fix improved (stale-field crash guard; trial pricing noted).
- F09-04 - confirmed; minimal price-only filter endorsed.
- NEW-01 - added (High, source-verified).
- NEW-02 - added (Low, source-verified).
- Runtime: not re-probed; no dispatcher probe was authorized.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-INFOVALUE` - get_value_of_information returns a code instead of throwing after a parcel sale. Source: `tools/registry/info-value.ts`. Test: `tests/unit/tools/enh-info-value.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F09-01 | Medium | OPEN | No live consumer: `recommendedVarietyId` is only written in `engine/strip-trials.ts:352,378-380`; no planting or seed-order path reads it. |
| F09-02 | Low | OPEN | `stripTrialEstimate` still recomputes from `trialYearResult` (`engine/strip-trials.ts:178-182`) instead of the frozen `settledResults` (`:292-320`). |
| F09-03 | Low | OPEN | `tools/registry/info-value.ts:185-202` still prices scouting only from existing `histories`; FIX-INFOVALUE added only the acreage guard, so unscouted fields remain unquoted. |
| F09-04 | Low | OPEN | `info-value.ts:164-168` still feeds all submissions to `forecastIntervalCoverage`; `engine/weather.ts:1792-1827` still scores non-builtin variables against the rain indicator when no resolvers are passed. |
| NEW-01 | High | FIXED FIX-INFOVALUE | `info-value.ts:97-116,185-202` now filters sold fields, skips non-positive acres and returns `UNKNOWN_FIELD`; test `tests/unit/tools/enh-info-value.test.ts`. |
| NEW-02 | Low | OPEN | `engine/scouting.ts:131` still publishes moisture-focus `soilWaterIndex` as `organicMatterPct / 5`, not a water index. |
<!-- closure-pass:end -->
