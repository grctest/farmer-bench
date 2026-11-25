# Stage 1 — Pool and pH orientation

**Question:** does the agent see N/P/K pools and pH before deciding? **Verdict: partial — pools and pH are visible; the computed sufficiency/limiting nutrient is not.**

## Design intent
`lat.md/crops.md#Nutrients and fertilizer` and `lat.md/nutrient-herd-detail.md#Recommendations` give the agent soil pools and pH as decision inputs; `lat.md/tools.md#Observations` requires observations to expose actionable state.

## What works
- `get_field_status` returns `soil.nitrogenKgHa`, `phosphorusKgHa`, `potassiumKgHa` and `ph` (`src/farmbench/tools/registry/observability.ts:256-264`); `FieldObservation` carries `ph` and soil N (`src/farmbench/engine/observe.ts:137,178`). `get_nutrient_status` returns all four pools plus lime/stone/compaction (`observability.ts:1189-1200`).
- `get_nitrogen_balance` returns nitrate, mineralization/denitrification fluxes and the WFPS gate (`observability.ts:1217+`); `get_corn_mrtn_n_rate_band`/`get_nutrient_rate_advice` are registered for calibrated guidance.
- Fallback schemas expose `fieldId`/`field_id` and `growthStageAtApplication` (`input-schema-fallbacks.json#get_nutrient_status`).

## What is broken for an AI agent
- **`get_nutrient_status.sufficiency` is a static placeholder**, not the live value: nitrogen points to an MRTN tool, phosphorus `≥12 → 'excessive'`, potassium `≥90 → 'adequate'` (`observability.ts:1201-1210`). These thresholds do not come from `nutrientSufficiency` or `cropUptakeBaseline`.
- The live sufficiency per N/P/K, `nutrientQuality`, limiting nutrient, uptake so far vs demand, and thermal-time progress are computed inside `applyCropNutrientUptake` (`src/farmbench/engine/crop-nutrients.ts:188-235,268-286`) but **never persisted on field/stand state** and never projected into `buildObservation`. The agent cannot tell which nutrient is currently capping growth.
- `growthStageAtApplication` is accepted but does not change the returned sufficiency rows.

## How to fix
1. Persist a bounded `nutrientUptake`/`sufficiency` seam on the crop stand from `applyCropNutrientUptake` (per-nutrient actual/potential ratio, limiting nutrient, cumulative uptake vs baseline).
2. Project that seam into `FieldObservation`, `get_field_status` and make `get_nutrient_status.sufficiency` derive from it, with `enablingTool: 'fertilise_field'` and the product that would close the gap.
3. Add a seeded test that a low-P field reports `limitingNutrient: 'phosphorus'` before yield is capped.
