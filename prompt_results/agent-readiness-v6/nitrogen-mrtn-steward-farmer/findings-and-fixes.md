# Findings and fixes

Re-derived on 2026-12-29 from the current tree for `prompts/scenario-prompts/29-nitrogen-mrtn-steward-farmer.md`.

Method: source-first verification. Evidence class `source-verified` only — runtime behaviour was not re-probed.

| Id | Severity | Finding | Exact fix |
|---|---|---|---|
| N29-R1 | High | No caller builds a `FallNitrogenPlan`, so `cornNitrogenRecommendation(...).fallAdjustedLbNPerAcre` is unreachable and the `fallPlan` key is accepted by the `fertilise_field` fallback schema but silently ignored. | In `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` (around line 1701) build a plan via `fallNitrogenAssessmentFromState({ applicationDay: state.clock.day, soilTempC: field.soil.temperatureC, form: fallNitrogen?.form ?? 'urea', rateLbNPerAcre: rateValue, inhibitorUsed: input['inhibitorUsed'] === true, springPrecipMm: input['springPrecipMm'] ?? 0 })` and pass `fallPlan` into `authoritativeCreditedNRecommendation`; in `src/farmbench/tools/registry/observe.ts#observeToolEntries` (`get_corn_mrtn_n_rate_band`, line 761) add optional fall-plan/`nitrogenForm`/`inhibitorUsed`/`springPrecipMm` inputs and return `fallAdjustedLbNPerAcre`. If instead the capability is deferred, remove `fallPlan`/`fall_plan` from `TOOL_ARG_KEYS_BY_NAME['fertilise_field']` and declare it `unsupported` in `AUDITED_TOOL_ARG_KEYS` so `unsupportedToolArgs` rejects it. |
| V29-04 | Medium | Readout and fertilizer builder compute the soil-test nitrate credit differently: `observe.ts#observeToolEntries` calls `soilTestNitrateCredit(latestTest, clock, field.cropStand !== undefined)`, while `createFertilizerWorkOrder` calls `soilTestNitrateCredit(latestTest, clock, false)` and then always applies `nitrateCreditDecay`. With no crop stand the readout reports a higher credit than the order builder enforces. | Add one shared helper in `src/farmbench/engine/soil-test.ts` (e.g. `creditedSoilTestNitrateLbNPerAcre(record, clock, activeGrowingConditions)` returning `measuredKgHa * (activeGrowingConditions ? 0.5 ** (ageDays / SOIL_TEST_NITRATE_HALF_LIFE_DAYS) : 1) * KG_HA_TO_LB_ACRE`) and call it from both `observe.ts#observeToolEntries` and `registry-work-orders.ts#createFertilizerWorkOrder` with the same `activeGrowingConditions` predicate; delete the builder's inline `nitrateCreditDecay` branch. |
| N29-M1 | Medium | Cereal-rye immobilization and alfalfa stand-quality credits are engine-only: `get_corn_mrtn_n_rate_band` admits only `previousCropId`/`field_id`, and the fertilizer builder passes neither `coverCropId`/`coverTerminationDaysBeforePlanting` nor `alfalfaStandQuality`, so alfalfa always nets the conservative 60 lb (`unknown`) and rye never adds the 30 lb back. | Extend the `get_corn_mrtn_n_rate_band` schema in `src/farmbench/tools/registry/observe.ts#observeToolEntries` to admit `alfalfaStandQuality`, `coverCropId` and `coverTerminationDaysBeforePlanting`, and thread them into `authoritativeCreditedNRecommendation`; in `registry-work-orders.ts#createFertilizerWorkOrder` read persisted cover/termination state (or accept the same keys) so the order builder matches. |
| N29-M2 | Medium | `recordedManureNitrogenCreditLbNPerAcre` sums every `manureApplicationRecords` row for a field regardless of `appliedAt.yearIndex`, so in a second crop year the prior year's year-one available N is credited again. | Change `src/farmbench/engine/nutrient-recommendations.ts#recordedManureNitrogenCreditLbNPerAcre` to take a `cropYearIndex` and filter `record.appliedAt.yearIndex === cropYearIndex` (or apply a documented residual decay); pass `state.clock.yearIndex` from both `observe.ts#observeToolEntries` and `registry-work-orders.ts#createFertilizerWorkOrder`. |
| N29-L1 | Low | `SOYBEAN_NITROGEN_CREDIT_BAND` (30–50) and `ALFALFA_NITROGEN_CREDIT_BANDS` are declared in `src/farmbench/engine/nutrient-recommendations.ts` (lines 185, 222) with zero callers in `src/` (declaration only); only the scalar midpoints are wired. | Either publish them on `get_corn_mrtn_n_rate_band` output (e.g. `soybeanCreditBand`, `alfalfaCreditBands`) or delete the dead constants; add a unit test asserting the published bands are consumed by the readout. |

## Regression scenarios (positive and negative)

Each fix needs both a positive and a negative scenario:

- **N29-R1**
  - Positive: engine `cornNitrogenRecommendation({ previousCropId: 'corn', fallPlan: { form: 'anhydrous', rateLbNPerAcre: 200, applicationDay: 300, soilTempC: 6, inhibitorUsed: true, springPrecipMm: 120 } })` returns `fallAdjustedLbNPerAcre > recommendedLbNPerAcre`; a dispatcher `get_corn_mrtn_n_rate_band` call supplies the plan and returns the adjusted rate.
  - Negative: a `fertilise_field` call carrying `fallPlan` with no consumer must either be honoured or rejected by `unsupportedToolArgs`, never silently accepted; assert `unsupportedArgs` does not omit an unsupported `fallPlan`.
- **V29-04**
  - Positive: with a 60-day-old completed test and no crop stand, readout and builder credit are equal (undecayed); with a crop stand both return the 30-day-half-life decayed credit.
  - Negative: a test with `soilTestResultAvailable === false` yields zero credit in both paths; a test with `invalidatedAnalytes: ['nitrateNitrogenPpm']` yields zero in both.
- **N29-M1**
  - Positive: `get_corn_mrtn_n_rate_band({ previousCropId: 'alfalfa', alfalfaStandQuality: 'good' })` nets 120 not 60; `coverCropId: 'cereal_rye'` with `coverTerminationDaysBeforePlanting: 5` adds the 30 lb immobilization penalty.
  - Negative: omitting the new inputs keeps the conservative `unknown` = 60 credit and adds zero rye penalty (no over-crediting).
- **N29-M2**
  - Positive: a manure record from a prior crop year is excluded from the current-year credit; a same-year record is still credited once.
  - Negative: two records in the same year credit both exactly once; zero records reports 0.
- **N29-L1**
  - Positive: the readout exposes the soybean 30–50 and alfalfa good/fair/second-year bands; a test asserts the constant values appear.
  - Negative: removing the dead constants must not change any numeric rate (midpoints stay 40/120/75/30/60).

## Notes

- Prior report contents were replaced: this run re-derives findings from the current tree only.
- Runtime probes (fixed-seed dispatcher runs) were not performed in this pass.
- No source, tests, catalogs, configuration or `lat.md/` files were modified during this audit.
