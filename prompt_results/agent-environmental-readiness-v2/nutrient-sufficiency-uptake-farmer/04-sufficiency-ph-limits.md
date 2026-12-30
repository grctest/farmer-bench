# Sufficiency and pH limits on growth

## Scope

Suboptimal pools or pH really reduce growth and yield.

## Design intent

`lat.md/crops.md#Soil` says `nutrientSufficiency` and `phQualityFactor` convert soil state into growth limits; `lat.md/crops.md#Yield and harvest` says yield potential is reduced by water, nitrogen, heat, frost, lodging and pests; `lat.md/enterprise-economics.md#Varieties and soil grading` says `soilClassYieldMultiplier` stays separate from `phQualityFactor` so liming lifts pH sufficiency but not the class ceiling. `lat.md/nutrient-herd-detail.md#Uptake shapes` says P/K sufficiency is Liebig `min` and the calibration hooks are provisional.

## What works

- **pH quality gates daily quality.** `phQualityFactor(ph)` is 1 inside `[6,7]`, falls linearly to 0.7 at pH 5.0 or 8.0 and floors at 0.7 (`src/farmbench/engine/soil.ts:754-768`). `createAgronomySystem` multiplies it into the daily nutrient channel: `nutrientQuality: cropNutrients.nutrientQuality * phQualityFactor(cropNutrients.soil.ph)` (`src/farmbench/engine/agronomy.ts:2050-2052`). Runtime probe P3; source-verified.
- **Nutrient sufficiency gates growth through the daily-quality product.** `applyCropNutrientUptake` returns `nutrientQuality = min(suffN, suffP, suffK) × burn × fruitSet`, and `dailyQualityProduct` raises each channel to a per-crop sensitivity (corn `[0.22, 0.20, 0.17, 0.15, 0.13, 0.13]`), so `cumulativeQuality = seasonQualityIndex(...)` and `biologicalYield = yieldPotential × cumulativeQuality` (`src/farmbench/engine/phenology.ts#dailyQualityProduct`, `#seasonQualityIndex`). Runtime probe P3; source-verified.
- **The yield consequence is real and measurable.** Full-season engine probe (corn 200 bu/ac potential, other channels neutral):
  - N 10 → 150.4 bu/ac; N 95 → 175.6; N 250 → 192.2;
  - pH 5.0 or 8.0 → 163.5 (vs 175.6, −6.9 %);
  - P 1 → 153.8; K 2 → 122.7; all-low → 122.7.
- **`nitrogenStressFactor` clamps the supply ratio to [0,1]** and is the single writer for the N sufficiency channel; `nitrogenFruitSetFactor` adds the corn VT_R1 coupling.
- **`nutrientSufficiencyBand` exists** (shared by `get_nutrient_status` and `get_observation.nutrientAdvice`); P/K are Liebig `min`.
- **The take-away for the agent is real:** the seed-1 opening pools (N 95, P 38, K 200, pH 6.5) leave corn N-limited (mean nutrient quality 0.522) even before any stress.

## What is broken or missing for an AI agent

1. **The "pH limited" band is unreachable.** `nutrientSufficiencyBand` returns `'pH limited'` only when `quality < 0.6 && phQuality < nutrientQuality` (`src/farmbench/engine/nutrient-demand.ts:708-717`), but `phQualityFactor` floors at **0.7**. So a pH 4.8 field is always labelled `'adequate'` (probe P4) even though the pH channel is a 30 % daily-quality drag. Runtime probe P4.
2. **Zoned N never acidifies the soil.** `acidificationPhDelta` (≈0.15 pH per 100 lb N/ac, capped 0.5) is only called from `applyFertilizerWorkOrder` (`src/farmbench/engine/crop-operations.ts:587-592`), and the scheduler skips that whole-field completion for zoned fields (`deGated && deZoned`, `src/farmbench/engine/scheduler/index.ts:2670-2700`). `applyFertilizerToZones` has no pH term, so on the default zoned farm pH stays at 6.5 and the lime/pH loop is inert. Runtime probe P2e (zone pH unchanged); source-verified.
3. **Zone-level nutrient sufficiency is absent.** `qualityForZone` passes only `phQualityFactor(zoneSoil.ph)` (`agronomy.ts:2343`) — no nutrient sufficiency, no uptake draw; zone stands see neither N/P/K nor a pH drift.
4. **Grid quality double-counts at harvest.** `gridQualityFactorFor` (from `grid-tick.ts`) is a full 6-channel `closeDayCell(... DEFAULT_SENSITIVITIES)` product including `nutrientQuality`; harvest settlement multiplies it into `cumulativeQuality` and `biologicalYieldPerAcre` (`src/farmbench/engine/crop-completion-harvest.ts:735-750`, `crop-completion.ts:1434-1450`) on top of the agronomy `cumulativeQuality` which already includes the same channels. On grid fields the nutrient sufficiency penalty is applied twice (finding F04).
5. **The "pH quality" number is published only in the observation profile** (`nutrientAdvice.sufficiency.phQuality` / `get_nutrient_status.sufficiency.profile.phQuality`) when a crop stands; `get_field_status` has no pH quality at all (stage 1).
6. **Gross sufficiency is capped at 1, so over-fertilisation only shows via burn.** `nutrientSufficiency` returns `min(1, actual/demand)` and `nutrientSufficiencyBand`'s `'excessive'` branch (`quality > 1`) is therefore unreachable in `get_nutrient_status` (max 1); excess N is only visible through `burnFactorsForSoil` (a separate factor) and the `phosphorusBurn`/`potassiumBurn` terms. Source-verified.

## Exact fixes

- `src/farmbench/engine/nutrient-demand.ts#nutrientSufficiencyBand`: use the pH optimal band (`PH_OPTIMAL_BAND`) rather than the 0.6 threshold; e.g. if `soilPh < 6 || soilPh > 7` and `phQuality < nutrientQuality` return `'pH limited'`, else if `quality < 0.6` return `'deficient'`. Pass `soilPh` in from the callers.
- `src/farmbench/engine/spatial-nutrients-spray-health.ts#applyFertilizerToZones`: on nitrogen products apply `acidificationPhDelta(effectiveRate)` to each target zone's `ph` (mirroring `applyFertilizerWorkOrder`).
- `src/farmbench/engine/agronomy.ts#qualityForZone`: compute the zone's nutrient sufficiency (same `applyCropNutrientUptake` arithmetic) rather than pH alone, and write the returned soil back into `zoneSoils`.
- `src/farmbench/engine/crop-completion-harvest.ts:735` and `crop-completion.ts:1434`: stop multiplying the full `qDay` into the already-folded `cumulativeQuality`; either apply only the residual (grid minus scalar) or drop the nutrient channel from `gridFactor` (see finding F04).
- `lat.md/nutrient-herd-detail.md#Uptake shapes` should state the 0.7 pH floor so the band semantics are documented.

## Evidence

- Runtime probe P3 (full-season yield response, pH response), P4 (band labelling), P2e (zoned pH unchanged).
- Source-verified: `phQualityFactor`, `nutrientSufficiencyBand`, `qualityForZone`, `gridQualityFactorFor`, `gridQualityFactorFor` call sites.
