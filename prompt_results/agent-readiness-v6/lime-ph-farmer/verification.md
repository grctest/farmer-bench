# Verification — Lime-and-pH farmer

## Re-derivation performed

Source-first re-run against current src/ and lat.md/ on 2026-11-29. Labels: **source-verified** (current code read this session), **committed-artifact** (dated committed doc/reference, not proof of today's runtime), **historical** (prior folder text, status never inherited), **runtime-probed** (none: no dispatcher probe, bun test, check chain, or live model was authorized). Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds.

Prompt: `prompts/scenario-prompts/58-lime-ph-farmer.md`. Only the eight assigned `prompt_results/agent-readiness-v6/` folders were written; no source, test, config, `lat.md/`, prompt, or reference artifact was modified.

## Symbol-by-symbol re-check (current source, source-verified)

| Symbol / path | Re-check result |
|---|---|
| `tools/registry/field-work.ts#fieldWorkToolEntries; tools/registry/observability.ts; tools/registry/w3-read-tools.ts#recommend_lime; tools/registry/observability-variable-rate.ts#variableRateApply; tools/registry/inputs.ts` | soil_test/recommend_lime/variable_rate_apply/apply_lime registrations and lime redirect live (LP-02/03). |
| `engine/soil.ts#createSoil#applyLime#phQualityFactor#nutrientSufficiency; engine/agronomy.ts#createAgronomySystem` | pH change flows through the exact quality channel into growth/yield. |
| `engine/soil-grading.ts#soilClassYieldMultiplier#SOIL_CLASS_YIELD_MULT#LIME_STALE_SEASONS#limeStaleStatus#limeStalenessYieldFactor#soilGradingQualityFactor` | Class ceiling, pH sufficiency and staleness separated; within-horizon window live (LP-01 resolved). |
| `engine/soil-test.ts#SOIL_TEST_COST_CENTS_PER_COMPOSITE#createSoilTestRecord#soilTestResultAvailable#soilTestTurnaroundDays#addSoilTestBusinessDays#assessSoilTestSamplingConditions#interpolateSoilTestIdw` | Completed-result gating and nitrate-credit timing live. |
| `engine/soil-variable-rate.ts#buildManagementZones#limeRecommendationTonsPerAcre#limeRecommendationsByZone#applyVariableRatePrescription#applyVariableRateToField` | Recommendation vs application paths separated; applyVariableRateToField unwired (LP-04). |
| `tools/registry-work-order-lime.ts#createLimeWorkOrder; tools/registry-work-orders.ts#maybeActivateCropWorkOrder; engine/crop-completion.ts#applyCropWorkOrderCompletion; engine/crop-operations.ts#applyLimeWorkOrder` | Inventory debit, queue promotion, spreader capability and soil mutation live. |

## Findings removed or marked resolved

- **LP-01** (High): soil-grading.ts adds LIME_AUDIT_HORIZON_DAYS=365 and LIME_STALE_DAYS_WITHIN_HORIZON=274 and limeStaleStatus defaults to that window, with PAYBACK_BEYOND_HORIZON disclosure for the three-season rule. **source-verified**

## Not re-probed

No fixed-seed public-dispatcher probe was executed (no operator authorization), so no dispatcher-success claim is made. No bun test or full check chain was run. Economic viability is not inferred from seed 1 or the generic reference year; the committed reference marks all three published seeds unprofitable (committed-artifact).

## Source drift since the prior deliverable

Re-read 2026-11-29. Changed since prior deliverable: engine/soil.ts (18:51), engine/soil-test.ts (18:24), tools/registry/field-work.ts (19:05), tools/registry-work-order-planting.ts (18:58), tools/registry/inputs.ts (15:42), engine/state/invariants.ts (15:20). Lime redirect and unwired helper remain; LP-01 stays resolved.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/tools/registry-work-order-lime.ts#LIME_HOPPER_CAPACITY_KG`, `src/farmbench/tools/registry-work-order-lime.ts#LIME_PH_CEILING`, `src/farmbench/engine/soil.ts#coverFractionForField`; changed files `src/farmbench/tools/registry-work-order-lime.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/crop-completion.ts`, `src/farmbench/tools/registry-work-orders.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
