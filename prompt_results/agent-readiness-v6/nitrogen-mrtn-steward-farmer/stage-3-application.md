# Stage 3 — Application

**Verdict:** Fully functional by source. **Evidence class:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `field-work.ts#fieldWorkToolEntries` (`soil_test`, `fertilise_field`, `apply_lime`); `inputs.ts#inputsToolEntries` (`order_input`) | one entry each | source-verified |
| Reachable | `registry.ts#availableToolsForState`; `REQUIRED_TOOL_ARGS.fertilise_field:286-290` | field/product/rate admitted | source-verified |
| Executed | `dispatcher.ts:1291` → work-order handlers | validation admits `rateLbPerAc`, `productId`, `lotId` | source-verified |
| Effective | `engine/fertilizer.ts#fertilizerNutrientApplication`; `engine/soil.ts#applyNutrients/#applyLime` | product→nutrient conversion, no caller pool overwrite | source-verified |
| Observable | `soil_test` result delayed via `soil-test.ts#soilTestResultAvailable` | pending visible | source-verified |
| Settled | work-order activation posts inventory/cash once | source-verified |
| Repeatable | guard paths reject invalid product/rate | source-verified |

## Complete trace

`soil_test` has a declared `schemaWithExtraArgs('soil_test','field_work',...)` (`field-work.ts:707`) covering grid sampling; `order_input` reserves catalog fertilizer; `fertilise_field` builds a work order through `registry-work-orders.ts:1113` using `authoritativeCreditedNRecommendation`. `apply_lime` raises pH via `soil.ts#applyLime`; `nutrientSufficiency` and `dailyNitrogenMineralizationKgHa`/`dailyDenitrificationLossKgHa` Read persisted truth. Inventory reservation and cash posting occur at activation/completion; `assertStateInvariants` guards pools. No finding unique to this stage; guidance-path blocker V29-04 prevents an agent from obtaining the MRTN rate that should drive `fertilise_field`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/fertilizer.ts#nitrogenRetentionForApplication`, `src/farmbench/engine/soil.ts#nitrateLeachingKgHa`, `src/farmbench/engine/soil.ts#runoffForField`. Historical stage analysis above is retained; no runtime probe was run.
