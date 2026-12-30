# 05 — Fertility and yield debit

## Scope

Do lost topsoil and nutrients reduce soil pools and settled yield, not just a display number?

## What the design promises

- `lat.md/crops.md#Soil` and `#Yield and harvest`: soil pools feed `nutrientSufficiency`, the daily quality product and settled yield; harvest nutrient export is capped by the available pool.
- `lat.md/environmental-systems.md#Environmental readiness integration`: the erosion/nutrient debit is live and settlement-backed.

## The live chain (source-verified)

1. **Erosion debit.** `applyErosionSoilDebit(soil, nightlySoilLossKgHa, 2, lossFraction)` (`soil.ts:1487`) computes:
   - `lossFraction = min(0.2, override ?? erosion/20_000)` (agronomy passes `min(0.002, nightly/100_000)`),
   - `organicMatterLostPct = OM × lossFraction × 1.5`,
   - `losses = pool × lossFraction × 2` for nitrate-N, P and K (pool-capped),
   - applies them through `applyNutrientFlux` (the same accounting as fertilizer/uptake), reduces OM and active organic N, and returns the new soil plus `soilLostKgHa`.
   - `createAgronomySystem` persists the returned soil and adds to `cropStand.soilLostKgHa`.
2. **Runoff debit.** `runoffForField` amounts are subtracted through `applyNutrientFlux(soilAfterWeather, {losses: runoff})` before the crop step.
3. **Pool → yield.** `applyCropNutrientUptake` (`src/farmbench/engine/crop-nutrients.ts:189`) computes `sufficiency` per nutrient from the current pools vs. potential demand, and returns `nutrientQuality = min(sufficiency N, P, K) × burn factors`. `createAgronomySystem` feeds `nutrientQuality × phQualityFactor` into the daily quality product (`agronomy.ts` ~2050), which `harvestedYield`/`yieldPotential` read at settlement.
4. **Observability.** `get_nutrient_status` reports the pools and sufficiency; `get_field_status` reports pools, `erosionLossKgHa` and `soilLostKgHa`.

## What the code gets right

- The debit is pool-capped (`Math.min(soil.pool, …)`), so erosion cannot drive a pool negative or double-debit beyond the pool.
- The debit is the same state transition the crop reads (no parallel "erosion multiplier"); it does not just return a notice.
- `soilLostKgHa` is persisted per stand and surfaced, so the agent can see the cumulative loss.
- Harvest nutrient export is pool-capped, so the two seams do not compete for phantom nutrients.

## What is broken or missing

1. **The per-year debit is small relative to the starting pools.** On `F-001` (P 38, K 200, OM 4.2), conventional bare erosion ≈ 1,172 kg/ha/yr gives a nightly `lossFraction` of ≈ 3.2e-5 → about 2.4% of P/K per year (P ≈ 37.1, K ≈ 195, OM ≈ 4.13). A no-till crop is ≈ 183 kg/ha/yr → < 0.5%. The agent cannot measurably move yield through erosion in one year. (Medium — the "starting-pool soil proxy" caveat, `source-verified` arithmetic)
2. **`soilLostKgHa` is not a yield input.** The displayed soil loss accumulates but nothing reads it for yield/quality; only the (small) pool deltas matter. An agent could be misled into thinking the tonnage itself is the debit. (Low, `source-verified`)
3. **OM loss has no yield path of its own** beyond the small active-organic-N pool and infiltration/field-capacity changes; a 1.8% OM drop is effectively invisible in one season. (Low, `source-verified`)
4. **No explicit topsoil-depth/rooting-depth coupling.** There is a `rootingDepthCm` field used for compaction, but `applyErosionSoilDebit` does not reduce it. Deep topsoil loss in the docs ("lost topsoil") is represented only by the pool percentages. (Low, `source-verified`)

## Fixes

- Calibrate the erosion nutrient flux against the starting pool: either set opening test P/K nearer the `PHOSPHORUS_RUNOFF_THRESHOLD_KGHA`/`POTASSIUM_RUNOFF_THRESHOLD_KGHA` boundaries, or apply a per-event surface-enrichment concentration (kg nutrient per kg eroded soil) rather than a fraction of the whole pool. That makes tillage choice visible to `sufficiency` within one 365-day season.
- Make `soilLostKgHa` feed a topsoil-depth/rooting-depth or yield term (bounded), so the displayed loss is not cosmetic.
- Couple OM loss to water-holding (already partially via `fieldCapacityMmForTexture`) and document the expected one-year delta in the read (`get_erosion_status` could show the projected pool change).

## Verification

Source: `src/farmbench/engine/soil.ts:1487` (`applyErosionSoilDebit`), `:1435` (`phosphorusPotassiumRunoffKgHa`); `src/farmbench/engine/crop-nutrients.ts:189` (`applyCropNutrientUptake`); `src/farmbench/engine/agronomy.ts:1540–1580,2050`; `src/farmbench/engine/yield.ts`.

Magic numbers checked: `PHOSPHORUS_RUNOFF_THRESHOLD_KGHA = 12`, `POTASSIUM_RUNOFF_THRESHOLD_KGHA = 90` (`soil.ts` ~1363–1365), `lossFraction` clamped to `0.002` in `agronomy.ts`.

- Evidence class: `source-verified` (arithmetic on current constants)
- Outcome: **real state mutation, but a weak single-season yield lever**
