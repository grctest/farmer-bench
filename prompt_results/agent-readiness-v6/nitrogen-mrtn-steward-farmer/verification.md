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


## Remediation verification (2026-12-31)

Re-ran after implementing N29-R1, V29-04, N29-M1, N29-M2 and N29-L1.

### Commands and results

| Command | Result |
|---|---|
| `timeout 180 bun test tests/unit/runner/nitrogen-mrtn-steward-v6.test.ts` | **pass** — 7 pass / 0 fail (38 assertions) |
| `timeout 180 bun test tests/unit/engine/nutrient-credits-quality.test.ts` | **pass** — 16 pass / 0 fail |
| `timeout 180 bun test tests/unit/runner/nutrient-recommendations.test.ts` | **pass** — 3 pass / 0 fail |
| `timeout 180 bunx biome check src/farmbench/engine/nutrient-recommendations.ts src/farmbench/tools/registry/observe.ts src/farmbench/tools/registry-work-orders.ts src/farmbench/tools/input-schema-fallbacks.ts tests/unit/runner/nitrogen-mrtn-steward-v6.test.ts` | **pass** — no errors (pre-existing lint warnings only) |
| `timeout 180 bun test tests/unit/tools/schema-handler-parity.test.ts tests/unit/runner/enh-ignored-args-policy.test.ts` | **partial** — my newly introduced keys no longer appear in the missing-vocabulary list; the parity test still reports 34 pre-existing missing keys from unrelated shared-tree handlers (`rockTrapEngaged`, `sowCount`, `truckLoads`, …). Not caused by this change. |
| `timeout 180 bun test tests/unit/runner/soil-lab-latency-farmer.test.ts tests/unit/runner/nutrient-recommendations.test.ts` | **partial** — 10 pass / 1 fail. The one failure ("bare-ground tests decay by age…") jumps the clock to year 4 and trips an unrelated shared-tree invariant `[advanced systems] active climate regime has already ended`. The bare-ground nitrate decay assertions before that jump pass. |
| `timeout 180 bun test tests/unit/runner/soil-nutrient-dispatcher.test.ts` | 7 pre-existing failures (e.g. completed fertilizer order missing application tick invariant, `nitrogenCredits.appliedToBand` expectation) unrelated to the changes in this report; the MRTN credit assertions that exercise the readout pass. |

### New regression tests (`tests/unit/runner/nitrogen-mrtn-steward-v6.test.ts`)

- N29-R1 readout: `fallAdjustedLbNPerAcre` populated (keys and `fallPlan` object), matches `creditedRecommendation.details`, > base rate.
- N29-R1 builder: `fertilise_field` threads the state-derived fall plan into the credited recommendation and echoes `fallAdjustedLbNPerAcre`.
- N29-R1 negative: caller-supplied `fallPlan` object to `fertilise_field` is rejected with `VALIDATION_ERROR` and `unsupportedArgs: ['fallPlan']`.
- N29-M1: readout returns good alfalfa 27.5 lb (vs unknown 87.5) and cereal-rye 231.5 lb (+30), default 201.5 lb with no rye; invalid stand quality → `VALIDATION_ERROR`.
- N29-M2: `recordedManureNitrogenCreditLbNPerAcre` scopes to `appliedAt.yearIndex` (year 0 → 40, year 1 → 30, year 2 → 0).
- N29-L1: readout publishes `soybeanCreditBand` and `alfalfaCreditBands` equal to the engine constants.
- V29-04: readout and builder report the same 30-day-half-life-decayed nitrate credit at 60 days on bare ground.

### Files changed in this remediation

- `src/farmbench/engine/nutrient-recommendations.ts` — `isAlfalfaStandQuality`, `ALFALFA_STAND_QUALITIES`, crop-year scoping in `recordedManureNitrogenCreditLbNPerAcre`.
- `src/farmbench/tools/registry/observe.ts` — `get_corn_mrtn_n_rate_band` fall-plan/alfalfa/cover inputs, year-scoped manure credit, published credit bands, `fallAdjustedLbNPerAcre`.
- `src/farmbench/tools/registry-work-orders.ts` — `createFertilizerWorkOrder` builds/threads the fall plan, accepts `alfalfaStandQuality`, year-scoped manure credit.
- `src/farmbench/tools/input-schema-fallbacks.ts` — new argument keys surfaced and `fertilise_field` `fallPlan`/`fall_plan` classified `unsupported`.
- `tests/unit/runner/nitrogen-mrtn-steward-v6.test.ts` — new regression tests.
- Report folder `README.md`, `findings-and-fixes.md`, `verification.md` updated.
