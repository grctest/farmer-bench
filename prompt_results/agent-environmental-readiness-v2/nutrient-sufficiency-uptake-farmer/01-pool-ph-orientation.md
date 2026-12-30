# Pool and pH orientation

## Scope

`get_field_status`, soil-test status; does the agent see N/P/K pools and pH before deciding?

## Design intent

`lat.md/crops.md#Nutrients and fertilizer` says fertiliser rates convert to nutrient applications and pools feed the crop; `lat.md/crops.md#Soil` names `nutrientSufficiency` and `phQualityFactor` as the growth limits; `lat.md/tool-catalog.md#Observation and memory` places `get_field_status` at order 1.5 and the observability group as the grounding surface; `lat.md/tool-domains.md#Schema fallbacks` describes the fallback argument keys every read must accept. `lat.md/nutrient-herd-detail.md#Uptake shapes` says the agent should read `evidenceStatus` and the returned reasons.

## What works

- **`get_field_status` exposes the scalar pools and pH.** Seed-1 day-1 field `F-001` row: `soil = {texture:'loam', organicMatterPct:4.2, nitrogenKgHa:95, phosphorusKgHa:38, potassiumKgHa:200, ph:6.5}`, plus `limeStatus:'none'`, `waterFilledPoreSpace:0.35`, `stoneLoad:2`. Runtime probe P1.
- **The observation carries the split mineral pools.** `get_observation` field row: `soilNitrateKgHa:55`, `soilAmmoniumKgHa:40`, `activeOrganicNKgHa:3750`, `nutrientAdvice.soilNitrogenLbPerAcre`, `soilPhosphorusLbPerAcre`, `soilPotassiumLbPerAcre`, `soilPh:6.5`, `phOptimalBand:{6,7}`. Runtime probe P1.
- **`get_nutrient_status` (order 1.93) is a dedicated pool/sufficiency read** returning N/P/K/pH, `limeStatus`, `stoneLoad`, `compaction`, and `sufficiency` with `limitingNutrient` and (with a stand) the `nutrientUptakeProfile` incl. `phQuality`. Source-verified; runtime probe P1.
- **`get_soil_report` / `get_soil_status`** exist for soil-test history and the `soil_test` tool is bookable (lat.md/precision-agronomy.md#Soil testing).
- **Zone soils exist in state.** Seed 1 materialises `zoneSoils` Z-01/02 with N 95, P 4.438 / 3.089, K 23.36 / 16.26, pH 6.5 (`openingZoneSoilsForField` applies ±1–2 % offsets in `src/farmbench/engine/scenario.ts`).

## What is broken or missing for an AI agent

1. **`get_nutrient_status` reports every nutrient "adequate" when no crop stands.** With `field.soil` set to N 10 / P 1 / K 2 and pH 4.8 (and even with `cropId:'corn'`), the response is `sufficiency: {nitrogen:'adequate', phosphorus:'adequate', potassium:'adequate', limitingNutrient:null}` and no `profile`. Cause: `getNutrientStatus` calls `nutrientUptakeProfile` only when `field.cropStand` exists, then defaults the row to `nutrientSufficiencyBand(1, 1)` (`src/farmbench/tools/registry/observability.ts#getNutrientStatus`, `sufficiencyFor` ~2768). A pre-plant read is false comfort. Runtime probe P4.
2. **`get_field_status` has no sufficiency band or pH quality.** Its soil block ends at `ph`; the only related key is `limeStatus`. An agent that reads only `get_field_status` (the cheapest orienting call) cannot tell a starved field from a fed one. Runtime probe P1 key dump.
3. **`get_observation.nutrientAdvice.sufficiency` is `null` without a stand.** The `nutrientAdvice` block is rich when `cropStand` exists but the sufficiency rows are `null` pre-plant, for the same reason as (1). Runtime probe P1/P4.
4. **Zone soil is invisible.** `get_field_status` zone rows are `{zoneId, acres, cropId, stage, yieldPotentialPct}` only; `get_zone_detail` has no soil block; `get_observation` zone rows are `{id, displayName, acres, weightSharePct}`. After a zoned fertiliser pass the applied N sits in `zoneSoils` and nothing in the tool surface reports it (see finding F02). Runtime probe P1 + P2.
5. **The opening zone P/K pools are ~10× smaller than the field mean** (P 38 → 4.4/3.1, K 200 → 23.4/16.3) and there is no read path to see the discrepancy (`openingZoneSoilsForField`, `src/farmbench/engine/scenario.ts`). A zoned-only soil read would be misleading if it ever existed.
6. **Soil-test status is not part of `get_field_status`.** `pendingSoilTest` and the latest analytes live in `get_observation` / `get_soil_report`; the field row carries `limeStatus` but not test status. No `soil_test` execution was re-probed here (source-verified only).

## Exact fixes

- `src/farmbench/tools/registry/observability.ts#getNutrientStatus`: compute the sufficiency band from soil state even when `stand === undefined` — fall back to `nutrientSufficiencyBand(soilPoolVsReference, phQualityFactor(field.soil.ph))` using `nitrogen_reference_lb_ac` for the crop (when supplied) and the P/K tier thresholds in `src/farmbench/engine/soil-variable-rate.ts#phosphorusRecommendationKgHa` / `potassiumRecommendationKgHa`; alternatively emit `sufficiency.status:'notEvaluated', reason:'no standing crop'` instead of `'adequate'`.
- `src/farmbench/tools/registry/observability.ts#getFieldStatus`: add `nutrientSufficiency` (per-nutrient band + `limitingNutrient`) and `phQuality: phQualityFactor(field.soil.ph)` to the `soil` block, reusing the same helper as `get_nutrient_status` so the two cannot drift.
- `src/farmbench/tools/registry/observability.ts#getZoneDetail` and `#getFieldStatus`: publish each zone's `SoilState` summary (N/P/K/pH/sufficiency) and the zone `weightSharePct`; optionally add a `zoneSoil` average to the field row.
- `src/farmbench/engine/observe-alerts.ts#nutrientAdvice`: allow `sufficiency` to be computed from the field soil when no stand exists (same fallback as above).
- Document the new field-status fields in `lat.md/crops.md#Nutrients and fertilizer`.

## Evidence

- Runtime probes P1 and P4 (see [verification.md](verification.md)).
- Source-verified: `getFieldStatus`, `getNutrientStatus`, `getZoneDetail`, `nutrientUptakeProfile`.
