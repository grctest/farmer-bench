# Stage 1 — Pool and pH orientation

## What the agent needs

Before any fertilize work order, the persona must see soil N/P/K pools, pH, lime status and a crop-specific sufficiency read that reflects staged uptake — not just raw pool totals.

## What works

- `get_nutrient_status` is registered (`src/farmbench/tools/registry/observability.ts:2330-2405`) and returns `soil.nitrogenKgHa`, `phosphorusKgHa`, `potassiumKgHa`, `ph`, `limeStatus`, `stoneLoad` and `compaction`. [source-verified]
- For a planted stand it builds a real uptake profile via `nutrientUptakeProfile` (`src/farmbench/engine/nutrient-demand.ts:712-762`): `relativeThermalTime`, per-nutrient `uptakeFraction`, `betaPeakRelativeThermalTime`, `limitingNutrient`, `nutrientQuality` and `phQuality`. [runtime-probed] A seed-1 corn stand at 400/1000 GDD with 50/10/20 kg/ha uptake returns nitrogen peak 0.625, phosphorus 0.75, potassium 0.4, limiting nutrient potassium, `nutrientQuality` 0.108, `phQuality` 1 at pH 6.5.
- `phQualityFactor` (`src/farmbench/engine/soil.ts:691`) is a real bounded gate: probe pH 4 → 0.7, pH 6 → 1, pH 8 → 0.7. [runtime-probed]
- The same field carries `get_nitrogen_balance` (nitrate pool, mineralization/denitrification flux, WFPS gate) as an enabling read (`observability.ts:2407-2446`). [source-verified]
- Docs: `lat.md/crops.md#Crops and soil#Nutrients and fertilizer`, `lat.md/nutrient-herd-detail.md#Uptake shapes`, `lat.md/precision-agronomy.md#Soil testing`, `lat.md/tool-catalog.md#Observation and memory`. [source-verified]

## What is broken or missing

- The `sufficiency` block still mixes authorities: `nitrogen` is a pointer string to an MRTN band, and `phosphorus`/`potassium` use fixed 12/90 kg/ha cutoffs (`observability.ts:2392-2399`) that are actually the P/K **runoff** thresholds (`soil.ts:1240-1242`), while a Liebig `profile` sits alongside. An agent can read two contradictory sufficiency signals. See N-04. [source-verified]

## How to fix

Make `sufficiency` a derived view of the published `profile` only: emit per-nutrient `nutrientSufficiency(uptake, potential)` and `phQuality`, drop the hardcoded 12/90 strings, and keep MRTN guidance in its own `recommendation` field.

## Renewal (current source)

Stage is fully functional: `get_nutrient_status` publishes the `nutrientUptakeProfile` with `phQuality`, and `observability.ts:2401` now derives sufficiency via `sufficiencyBand(nutrientQuality, phQuality)` (`:2473,2477`). The former conflicting 12/90 strings are resolved.
