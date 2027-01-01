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

## Implementation status (remediated 2026-12-31)

All five open findings are implemented and verified with targeted tests.

| Id | Severity | Status | Files / symbols changed | Tests / evidence | Intentional behaviour change |
|---|---|---|---|---|---|
| N29-R1 | High | Implemented and verified | `src/farmbench/tools/registry/observe.ts#observeToolEntries` (`get_corn_mrtn_n_rate_band`: admits fall-plan inputs `nitrogenForm`/`inhibitorUsed`/`springPrecipMm`/`applicationDay`/`soilTempC`/`fallPlan`, returns `fallAdjustedLbNPerAcre` and `fallAssessment`); `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` (builds a `FallNitrogenPlan` via `fallNitrogenAssessmentFromState` and re-runs `authoritativeCreditedNRecommendation` with `fallPlan`; exposes `fallAdjustedLbNPerAcre`); `src/farmbench/tools/input-schema-fallbacks.ts` (readout argument surface; `fertilise_field` `fallPlan`/`fall_plan` classified `unsupported`) | `tests/unit/runner/nitrogen-mrtn-steward-v6.test.ts` — "readout returns a fall-adjusted rate when a fall plan is supplied" (individual keys and `fallPlan` object), "fertilise_field threads the fall plan into the credited recommendation", "fertilise_field rejects a caller-supplied fallPlan object" (asserts `unsupportedArgs` contains `fallPlan`) | A caller-supplied `fallPlan` object on `fertilise_field` is now a hard `VALIDATION_ERROR` with `unsupportedArgs: ['fallPlan']` instead of being silently ignored; the order builder derives the plan from state (day, field soil temperature, observed spring rain, `nitrogenForm`/`inhibitorUsed`). The readout honours fall-plan inputs and publishes the fall-adjusted rate. |
| V29-04 | Medium | Implemented and verified | `src/farmbench/engine/soil-test.ts#soilTestNitrateCreditForDecision` shared by `observe.ts#observeToolEntries` and `registry-work-orders.ts#createFertilizerWorkOrder` (no inline decay branch remains; both always apply the 30-day half-life) | `tests/unit/runner/nitrogen-mrtn-steward-v6.test.ts` — "readout and fertilizer builder use the same decayed nitrate credit" (60-day-old bare-ground test: both 0.25 freshness) | None: the readout now reports the same decayed credit the builder enforces regardless of crop stand; `activeGrowingConditions` remains a stand-presence descriptor. |
| N29-M1 | Medium | Implemented and verified | `src/farmbench/engine/nutrient-recommendations.ts` (`ALFALFA_STAND_QUALITIES`, `isAlfalfaStandQuality`); `observe.ts#observeToolEntries` (`get_corn_mrtn_n_rate_band` admits and validates `alfalfaStandQuality`, `coverCropId`, `coverTerminationDaysBeforePlanting`; threads them into `authoritativeCreditedNRecommendation`); `registry-work-orders.ts#createFertilizerWorkOrder` accepts `alfalfaStandQuality` and already reads persisted cover/termination via `intercropNitrogenRecommendationInput`; `input-schema-fallbacks.ts` argument surfaces | `tests/unit/runner/nitrogen-mrtn-steward-v6.test.ts` — "readout admits alfalfa stand quality and late cereal-rye termination" (good alfalfa 27.5 vs default 87.5; cereal rye +5 days → 231.5; omit → 201.5; invalid stand → `VALIDATION_ERROR`) | None (previously unreachable inputs now exposed; default `unknown` fallback unchanged). |
| N29-M2 | Medium | Implemented and verified | `src/farmbench/engine/nutrient-recommendations.ts#recordedManureNitrogenCreditLbNPerAcre` (new optional `cropYearIndex` param filters `record.appliedAt?.yearIndex === cropYearIndex`); both callers in `observe.ts#observeToolEntries` and `registry-work-orders.ts#createFertilizerWorkOrder` pass `state.clock.yearIndex` | `tests/unit/runner/nitrogen-mrtn-steward-v6.test.ts` — "recorded manure credit is scoped to one crop year" (year 0 → 40, year 1 → 30, year 2 → 0, unfiltered legacy call → 70) | Prior-year manure records are no longer credited in a later crop year; same-year records still credit exactly once. |
| N29-L1 | Low | Implemented and verified | `src/farmbench/tools/registry/observe.ts#observeToolEntries` (`get_corn_mrtn_n_rate_band` output publishes `soybeanCreditBand` and `alfalfaCreditBands` from `SOYBEAN_NITROGEN_CREDIT_BAND` / `ALFALFA_NITROGEN_CREDIT_BANDS`) | `tests/unit/runner/nitrogen-mrtn-steward-v6.test.ts` — "readout publishes the soybean and alfalfa credit bands" | None: the previously declaration-only constants are now consumed by the public readout (`30–50` soybean band, good/fair/second-year alfalfa bands). |

### Commands run

- `bun test tests/unit/runner/nitrogen-mrtn-steward-v6.test.ts` — 7 pass / 0 fail
- `bun test tests/unit/engine/nutrient-credits-quality.test.ts` — 16 pass / 0 fail
- `bun test tests/unit/runner/nutrient-recommendations.test.ts` — 3 pass / 0 fail
- `bun test tests/unit/tools/schema-handler-parity.test.ts tests/unit/runner/enh-ignored-args-policy.test.ts` — pre-existing shared-tree failures unrelated to this change (see `verification.md`)
- `bunx biome check <touched files>` — no errors (pre-existing warnings only)
