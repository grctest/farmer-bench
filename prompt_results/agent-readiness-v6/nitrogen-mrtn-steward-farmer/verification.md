# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No runtime probe was run. All anchors were re-derived from the tree in this pass; no prior result was trusted.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/tools/registry/observe.ts#observeToolEntries` | yes | yes | yes | 5 |
| `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` | yes | yes | yes | 5 |
| `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/manure.ts#manureToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | 7 |
| `src/farmbench/engine/nutrient-recommendations.ts#cornMRTNNitrogenBand` | yes | yes | yes | 6 |
| `src/farmbench/engine/nutrient-recommendations.ts#cornNitrogenRecommendation` | yes | yes | yes | 4 |
| `src/farmbench/engine/nutrient-recommendations.ts#soybeanNitrogenGuidance` | yes | yes | yes | 3 |
| `src/farmbench/engine/nutrient-recommendations.ts#SOYBEAN_NITROGEN_CREDIT_BAND` | yes | yes | yes | **1 (declaration only)** |
| `src/farmbench/engine/nutrient-recommendations.ts#ALFALFA_NITROGEN_CREDIT_BANDS` | yes | yes | yes | **1 (declaration only)** |
| `src/farmbench/engine/nutrient-recommendations.ts#cerealRyeImmobilizationPenaltyLbAc` | yes | yes | yes | 2 |
| `src/farmbench/engine/nutrient-timing.ts#fallAnhydrousAllowed` | yes | yes | yes | 3 |
| `src/farmbench/engine/nutrient-timing.ts#wetSpringRetention` | yes | yes | yes | 11 |
| `src/farmbench/engine/nutrient-timing.ts#nitrateCreditDecay` | yes | yes | yes | 4 |
| `src/farmbench/engine/nutrient-timing.ts#splitNitrogenEfficacy` | yes | yes | yes | 5 |
| `src/farmbench/engine/nutrient-demand.ts#cropUptakeShapes` | yes | yes | yes | 6 |
| `src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake` | yes | yes | yes | 2 |
| `src/farmbench/engine/nutrient-demand.ts#betaUptakePeak` | yes | yes | yes | 2 |
| `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication` | yes | yes | yes | 5 |
| `src/farmbench/engine/fertilizer.ts#isFertilizerProductId` | yes | yes | yes | 6 |
| `src/farmbench/engine/soil.ts#applyNutrients` | yes | yes | yes | 19 |
| `src/farmbench/engine/soil.ts#applyLime` | yes | yes | yes | 9 |
| `src/farmbench/engine/soil.ts#nutrientSufficiency` | yes | yes | yes | 7 |
| `src/farmbench/engine/soil.ts#dailyNitrogenMineralizationKgHa` | yes | yes | yes | 6 |
| `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa` | yes | yes | yes | 7 |
| `src/farmbench/engine/soil.ts#nutrientMassBalance` | yes | yes | yes | 4 (0 production callers; tests only) |
| `src/farmbench/engine/soil-test.ts#createSoilTestRecord` | yes | yes | yes | 5 |
| `src/farmbench/engine/soil-test.ts#soilTestResultAvailable` | yes | yes | yes | 25 |
| `src/farmbench/engine/soil-test.ts#soilTestNitrateCredit` | yes | yes | yes | 11 |
| `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` | yes | yes | yes | 4 |
| `src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest` | yes | yes | yes | 8 |
| `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | yes | yes | yes | 11 |
| `src/farmbench/engine/manure-application.ts#calculateManureNutrients` | yes | yes | yes | 7 |
| `src/farmbench/engine/manure-application.ts#manureIncorporationTiming` | yes | yes | yes | 5 |
| `src/farmbench/engine/manure-application.ts#manureVolatilizationLossFraction` | yes | yes | yes | 2 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 30 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 43 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 |
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | yes | yes | yes | 12 |
| `src/farmbench/tools/registry.ts#providerVisibleTools` | yes | yes | yes | 10 |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | 13 |
| `src/farmbench/tools/registry.ts#availableToolsForState` | yes | yes | yes | 5 |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | yes | 7 |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | yes | 39 |
| `src/farmbench/engine/fertilizer.ts#nitrogenRetentionForApplication` | yes | yes | yes | 3 |
| `src/farmbench/engine/soil.ts#nitrateLeachingKgHa` | yes | yes | yes | 6 |
| `src/farmbench/engine/soil.ts#runoffForField` | yes | yes | yes | 7 |

## Tool registrations checked

| Tool | Registered in | Reached |
|---|---|---|
| `get_field_status` / `get_soil_status` / `get_nutrient_status` / `get_nitrogen_balance` | `src/farmbench/tools/registry/observability.ts` | yes |
| `get_soil_report` / `get_corn_mrtn_n_rate_band` / `get_soybean_nitrogen_guidance` | `src/farmbench/tools/registry/observe.ts` | yes |
| `soil_test` / `fertilise_field` / `apply_lime` / `harvest_field` | `src/farmbench/tools/registry/field-work.ts` | yes |
| `order_input` | `src/farmbench/tools/registry/inputs.ts` | yes |
| `apply_manure` | `src/farmbench/tools/registry/manure.ts` | registered; handler requires a herd (not reachable on the crops-only opening) |

## Key non-anchor symbols verified

| Symbol | Present | Caller status |
|---|---|---|
| `src/farmbench/engine/nutrient-recommendations.ts#fallNitrogenAssessmentFromState` | yes | **0 callers (dead)** |
| `src/farmbench/engine/nutrient-recommendations.ts#authoritativeCreditedNRecommendation` | yes | called by `observe.ts` and `registry-work-orders.ts` |
| `src/farmbench/engine/nutrient-recommendations.ts#recordedManureNitrogenCreditLbNPerAcre` | yes | called by `observe.ts` and `registry-work-orders.ts` |
| `src/farmbench/tools/work-order-planning.ts#fallNitrogenOrderCheck` | yes | called by `registry-work-orders.ts` line 1841 |
| `src/farmbench/engine/nutrient-recommendations.ts#SOYBEAN_NITROGEN_CREDIT_LB_AC` | yes | used by `rotationNitrogenCredits` and embedded-credit rule |
| `src/farmbench/engine/nutrient-recommendations.ts#ALFALFA_NITROGEN_CREDIT_LB_AC` | yes | used by `legumeNitrogenCreditLbAc` |

## Source files cited

- `src/farmbench/engine/crop-completion.ts` — present
- `src/farmbench/engine/crop-nutrients.ts` — present
- `src/farmbench/engine/fertilizer.ts` — present
- `src/farmbench/engine/manure-application.ts` — present
- `src/farmbench/engine/nutrient-demand.ts` — present
- `src/farmbench/engine/nutrient-recommendations.ts` — present
- `src/farmbench/engine/nutrient-timing.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/soil-test.ts` — present
- `src/farmbench/engine/soil.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/runner/tool-validation.ts` — present
- `src/farmbench/runner/scenario-library.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present
- `src/farmbench/tools/registry-types.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/tools/registry/field-work.ts` — present
- `src/farmbench/tools/registry/inputs.ts` — present
- `src/farmbench/tools/registry/manure.ts` — present
- `src/farmbench/tools/registry/observability.ts` — present
- `src/farmbench/tools/registry/observe.ts` — present
- `src/farmbench/tools/registry-work-orders.ts` — present
- `src/farmbench/tools/work-order-planning.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/crop-operations.md` | yes |
| `lat.md/nutrient-herd-detail.md` | yes |
| `lat.md/precision-agronomy.md` | yes |
| `lat.md/environmental-systems.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/lat.md` | yes |
| `lat.md/provenance-integrity.md` | yes |

## Not verified

- Runtime dispatcher behaviour, fixed-seed 365-day terminal state, persona profitability and terminal nutrient mass balance were not re-probed.
- `nutrientMassBalance` is a helper with no production caller; it cannot independently prove terminal mass balance in a run.

## Summary

- Anchors checked: 50
- Missing anchors: 0
- Zero-caller anchor constants: 2 (`SOYBEAN_NITROGEN_CREDIT_BAND`, `ALFALFA_NITROGEN_CREDIT_BANDS`)
- Dead helper of note: `fallNitrogenAssessmentFromState` (0 callers)
- lat.md references unresolved: 0

