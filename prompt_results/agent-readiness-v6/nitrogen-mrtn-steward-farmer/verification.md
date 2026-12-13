# Verification - nitrogen-MRTN steward

## Fixed setup

- Seed: 42
- Ruleset: `realism_v1` (`src/farmbench/engine/run-config.ts:241`)
- Opening scenario: `farm-year-1y` (`src/farmbench/runner/scenario-library.ts:78`)
- Horizon: 365 days
- Runtime: **not re-probed**; no dispatcher probe authorized.

## What was verified (source-verified)

- Public surface: `get_field_status`, `get_soil_status`/`get_soil_report`,
  `get_nutrient_status`, `get_nitrogen_balance`, `get_corn_mrtn_n_rate_band`,
  `get_soybean_nitrogen_guidance`, `soil_test`, `order_input`, `fertilise_field`,
  `apply_lime`, `harvest_field`, `apply_manure`, `get_profit_levers` are all
  registered exactly once (grep of the registry modules).
- Dispatcher path: `TOOL_REGISTRY` construction and duplicate-name assertion
  (`src/farmbench/tools/registry.ts:787-860`), `providerVisibleTools`
  (`:986`), `exportToolSchemas` (`:1052`), `availableToolsForState` (`:955`),
  `validateToolArgs` (`src/farmbench/runner/tool-validation.ts:286-351`),
  `normalizeToolArgKeys` (`src/farmbench/tools/registry-types.ts:358-406`),
  `invokeTool` -> `invokeToolCore`
  (`src/farmbench/runner/dispatcher.ts:924-946,1008-1500`).
- Recommendations: `cornMRTNNitrogenBand`, `cornNitrogenRecommendation`,
  `soybeanNitrogenGuidance`, `authoritativeCreditedNRecommendation`,
  `rotationNitrogenCredits`, `recordedManureNitrogenCreditLbNPerAcre`,
  `legumeNitrogenCreditLbAc`, `cerealRyeImmobilizationPenaltyLbAc`.
- Timing: `fallAnhydrousAllowed`, `wetSpringRetention`, `nitrateCreditDecay`,
  `splitNitrogenEfficacy`, `ureaIncorporationEfficacy`,
  `ureaIncorporationEfficacyFromHistory`, `isTopDressPastCutoff`,
  `fertilizerMaxRateLbPerAcre`, and their callers (grep).
- Demand/uptake: `cropUptakeShapes`, `cumulativeBetaUptake`,
  `betaUptakePeak`, `nutrientDemandForGddInterval`, `applyCropNutrientUptake`,
  `settleCropNutrientsAtHarvest` and their agronomy/harvest callers.
- Soil/test: `applyNutrientFlux`, `applyNutrients`, `applyLime`,
  `nutrientSufficiency`, `nutrientMassBalance`, `soilTestNitrateCredit`,
  `soilTestResultAvailable`, `soilTestAgeDays`, `settleSoilTestNitrateCredits`.
- Work orders: fertilizer builder (credits, decay, max rate, cutoff, expiry,
  inventory reservation, activation), lime booking/completion, manure
  application and record writing.
- Settlement: `computeNav`, `scoreFarmRun`, invariant call sites.

## What was not verified

- No runtime probe, no 365-day run, no tests (batch rules forbid the full suite).
- `nutrient-demand.ts` beta CDF internals were read but not exercised.
- `manure-application.ts` internals were checked via callers, not a full read.
- Persona profitability: **not established**.
- `lat check` was not run: the batch rules forbid the full check chain and the
  `lat` binary is not installed in this environment.

## Queries used

- grep `cornMRTNNitrogenBand|cornNitrogenRecommendation|soybeanNitrogenGuidance|nitrateCreditDecay`
- grep `SOYBEAN_NITROGEN_CREDIT_BAND|ALFALFA_NITROGEN_CREDIT_BANDS|CORN_MRTN_BANDS`
- grep `coverCropId|alfalfaStandQuality|fallPlan|fall_plan|inhibitor`
- grep `ureaIncorporationEfficacyFromHistory|carryoverNitrateCredit`
- grep `settleSoilTestNitrateCredits|soilTestNitrateCredit(|nitrateCreditSettlement`
- grep `applyCropNutrientUptake|settleCropNutrientsAtHarvest|soilNutrientUptakeKgHa`
- grep `manureApplicationRecords`
- reads: `nutrient-recommendations.ts` (full), `observe.ts:670-900,1550-1600`,
  `registry-work-orders.ts:1190-1790,2485-2635`, `field-work.ts:560-700,1030-1330`,
  `crop-nutrients.ts:1-413`, `nutrient-timing.ts:1-330,406-540`,
  `soil-test.ts:440-700`, `soil.ts:683-830,1001-1130`,
  `work-order-planning.ts:40-120,380-433`, `crop-operations.ts:440-800`,
  `registry-work-order-lime.ts:1-230`, `registry.ts:780-1115`,
  `dispatcher.ts:920-1500`, `registry-types.ts:250-410`,
  `registry/observability.ts:2280-2760`, `registry/manure.ts:195-830`,
  `strip-trials.ts:300-360`, `finance-system.ts:150-260`,
  `crop-completion.ts:1490-1600,1840-1880`,
  `crop-completion-harvest.ts:600-650`, `crop-zone-commit.ts:600-660`,
  `crop-zones.ts:185-200,1540-1550`, `scoring.ts:1060-1120`.

## Evidence summary

| Claim | Class |
|---|---|
| All persona tools registered once, phase-correct | source-verified |
| MRTN band and credited rate shared by readout and builder | source-verified |
| Fall-adjusted rate unreachable; `fallPlan` ignored | source-verified |
| Inhibitor/spring-precip caller-trusted | source-verified |
| Urea loss bypassed when flag omitted; rain branch dead | source-verified |
| Readout/builder nitrate divergence | source-verified |
| Cover/rye inputs unreachable | source-verified |
| Fall timing not revalidated after booking | source-verified |
| Unused credit-band constants; alfalfa stand quality unreachable | source-verified |
| Dry-bean credit unreachable | source-verified |
| Lime product mismatch at completion | source-verified |
| Readout trusts caller previous crop; `corn_early` rejected | source-verified |
| Manure path implemented but herd-gated | source-verified |
| Persona profitability | not established |
