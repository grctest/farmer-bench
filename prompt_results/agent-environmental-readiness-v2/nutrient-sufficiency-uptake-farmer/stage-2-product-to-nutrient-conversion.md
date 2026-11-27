# Stage 2 — Product-to-nutrient conversion

**Question:** do fertilizer products convert into real nutrient units added to the soil? **Verdict: works.**

## Design intent
`lat.md/crops.md#Nutrients and fertilizer` states rates convert to N/P/K via `fertilizerNutrientApplication`, with `applyNutrients` mutating soil.

## What works
- `fertilizerNutrientApplication(productId, rateLbPerAcre, treatedAreaFraction, nitrogenRetentionFactor)` converts pounds/acre to kg/ha, maps `fertilizer-n` → N, `fertilizer-p2o5` → elemental P, `fertilizer-k2o` → elemental K with published conversion helpers (`src/farmbench/engine/fertilizer.ts:6-10,32-66`; `src/farmbench/engine/soil.ts:731-739`). Inputs are validated (positive rate, fraction in (0,1], retention in [0,1]).
- The live fertilize work-order settlement calls it with `order.acres / field.acres` as the treated-area fraction, applies split/incorporation efficacy for N, and mutates soil via `applyNutrients` → `applyNutrientFlux` (`src/farmbench/engine/crop-operations.ts:200-230`; `src/farmbench/engine/soil.ts:587-596,648-690`).
- Costs post to the `fertilizer` ledger account; synthetic N acidifies pH (`crop-operations.ts:222-250`).
- `fertilise_field` is registered with fully expressible args (`productId`, `rateLbPerAcre`, `fieldId`, `incorporationPlanned`, `nitrogenForm`, `zoneId`, etc.) in `input-schema-fallbacks.json`, and `apply_lime` mutates pH (`soil.ts:623-635`).

## What is broken / missing for an AI agent
- The conversion is real but **not echoed back to the agent in nutrient units**: `fertilise_field` results report the product/rate, not the computed `nitrogenKgHa`/`phosphorusKgHa`/`potassiumKgHa` actually added. The agent must infer the pool change from a follow-up read.
- Zone/VRI paths (`spatial-nutrients-spray-health.ts:519`) call the same converter, but the agent gets no per-zone nutrient-unit receipt.

## How to fix
1. Include the `NutrientApplication` returned by `fertilizerNutrientApplication` (post-efficacy) in the `fertilise_field` result data so the agent can reconcile the pool change.
2. Add a seeded test: `fertilise_field` with a known product/rate increases `get_field_status.soil.nitrogenKgHa` by the published kg/ha amount and decreases cash by the posted cost.
