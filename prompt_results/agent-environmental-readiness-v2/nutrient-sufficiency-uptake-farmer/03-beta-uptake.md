# Beta-shaped uptake over thermal time

## Scope

Stage-shaped demand curves actually draw from the pools.

## Design intent

`lat.md/nutrient-herd-detail.md#Uptake shapes` says `cropUptakeShapes` returns beta `(alpha, beta)` curves, `cumulativeBetaUptake` is a normalized beta CDF, and demand is distributed over the GDD interval actually elapsed. `lat.md/crops.md#Nutrients and fertilizer` says the uptake drawn each tick is limited by what the standing crop can use. `lat.md/nutrient-herd-detail.md` also states the calibration hooks are provisional and that P/K sufficiency uses Liebig `min`.

## What works

- **Shapes are beta and differ per nutrient.** `cropUptakeShapes('corn')` = N `(3.5, 2.5)` peak 0.625, P `(4, 2)` peak 0.750, K `(3, 4)` peak 0.400 relative thermal time (`src/farmbench/engine/nutrient-demand.ts#cropUptakeShapes`, `#betaUptakePeak`). Runtime probe P3.
- **The CDF really is stage-shaped.** For corn N: cumulative fraction 0.044 at 25 % of GDD, 0.330 at 50 %, 0.791 at 75 % (`cumulativeBetaUptake`), so a single early application does not count as fulfilled late demand. Runtime probe P3.
- **`applyCropNutrientUptake` draws the real pool.** Each step subtracts `min(soilDemand, pool)` per nutrient via `applyNutrientFlux`; in the full-season engine probe the baseline field's 95 kg N/ha was fully drawn by ~52 % of thermal time (`nShareBy52pct = 1.0`, `endSoil.n = 0`). Runtime probe P3.
- **Legume fixation reduces soil demand** (`cropNitrogenFixationFraction`; soybean 0.6) and **yield scaling** uses `cropPotentialNutrientUptakeKgHa` (corn 200 bu/ac → 258 kg N/ha, 112 lb P₂O₅, 224 lb K₂O). Runtime probe P3 headers.
- **Amendments are credited per tick** via `amendmentNitrogenCreditPerTick` inside `createAgronomySystem` (bounded per persistence window).
- **The seasonal yield response is visible** (engine probe): corn at 200 bu/ac potential yielded 150.4 bu/ac at N 10, 175.6 at N 95, 192.2 at N 250.

## What is broken or missing for an AI agent

1. **Pool depletion crashes the next uptake tick (high).** After `applyNutrientFlux` fully draws the nitrogen pool it can leave `ammoniumNitrogenKgHa = −6.39e-14` (`soil.ts` ~800-806: `ammoniumRemoved = nitrogenRemoved − nitrateRemoved`). The next `applyCropNutrientUptake` calls `validateNutrientPools`, whose strict `!Number.isFinite || < 0` check (`soil.ts:1171`) throws `RangeError: soil nitrogen or physical pools are invalid`. The default seed-1 field has 95 kg N/ha against 258 kg/ha corn demand, so it depletes mid-season; because `tick.ts`'s system loop has no try/catch, the throw fails the tick/session. Reproduced at GDD step 52 in the engine probe (finding F01).
2. **The zoned (default) path never calls `applyCropNutrientUptake` for zone stands.** `qualityForZone` sets `nutrientQuality: phQualityFactor(zoneSoil.ph)` only (`src/farmbench/engine/agronomy.ts:2343`). Zone stands therefore get no nutrient-sufficiency signal at all; the only nutrient draw on the default farm is the grid kernel.
3. **The grid cell kernel credits OM mineralisation with no OM debit.** `grid-tick.ts` computes `mineralizedN = max(0, OM − 3) × 0.125` per tick and passes it to `nutrientCellTick`, which adds it to `available` before uptake (`src/farmbench/engine/spatial/kernels.ts:145-148`). The grid OM layer is mirrored from the scalar field and never decremented. At OM 4.2 that is 0.15 kg/ha/tick ≈ up to 219 kg N/ha over 1,460 ticks of free N (finding F03).
4. **`applyCropNutrientUptakeToCell` is dead code.** It still contains the same un-debited `mineralized` term (`src/farmbench/engine/spatial-nutrients-spray-health.ts:319-437`); only tests call it (`tests/unit/engine/spatial-nutrients-spray-health.test.ts`).
5. **The scalar path has no daily mineralisation term at all.** `applyCropNutrientUptake` draws from `soil.nitrogenKgHa` only; mineralisation runs separately in `updateSoilWithFlux` (to ammonium). This is fine, but the two paths disagree on where N comes from, which makes the grid and scalar nutrient budgets non-comparable (finding F03).
6. **No read surface exposes per-tick uptake progress or the beta curve** except `get_nutrient_status.sufficiency.profile` (when a stand exists) and `get_observation.nutrientAdvice`: they give `relativeThermalTime`, `actualUptakeKgHa`, `potentialUptakeKgHa`, `betaPeakRelativeThermalTime` — good, but only once a crop is standing (pre-plant it is `null`; see stage 1).
7. **Harvest export of the accumulated uptake is separate from the per-tick draw.** `settleCropNutrientsAtHarvest` re-derives removal from realised yield and clamps the *extra* export to the pool; unused uptake is returned to OM/P/K (`src/farmbench/engine/crop-nutrients.ts:328-400`). That logic is sound, but the exported amount is not surfaced in the harvest result (only `get_nutrient_status` shows the pool change).

## Exact fixes

- `src/farmbench/engine/soil.ts#applyNutrientFlux`: clamp the split pools to non-negative (`nitrateNitrogenKgHa: Math.max(0, nitrateAvailable - nitrateRemoved)`, `ammoniumNitrogenKgHa: Math.max(0, soil.ammoniumNitrogenKgHa - ammoniumRemoved)`) and make `validateNutrientPools` tolerate `|nitrogen − nitrate − ammonium| ≤ 1e-8` after the clamp. Add a regression test: draw a corn stand's full N pool down and assert the next `applyCropNutrientUptake` does not throw.
- `src/farmbench/engine/agronomy.ts#qualityForZone`: replace `nutrientQuality: phQualityFactor(zoneSoil.ph)` with the same sufficiency computation as the scalar path (callable via a per-zone `applyCropNutrientUptake`-style helper), and write the returned soil back to `zoneSoils` so the zone stand actually draws its pool.
- `src/farmbench/engine/spatial/grid-tick.ts` (`runCellKernels`, lines 1085-1092): either debit the OM layer for `mineralizedN` (using the scalar `dailyNitrogenMineralizationKgHa` authority) or drop the cell mineralisation credit so the raster and scalar budgets match.
- `src/farmbench/engine/spatial-nutrients-spray-health.ts#applyCropNutrientUptakeToCell`: remove (or wire it to the grid path) so the dead duplicate cannot drift further.

## Evidence

- Runtime probe P3: `cropUptakeShapes`, `cumulativeBetaUptake`, `betaUptakePeak`, baseline demand, and a 100-step full-season `applyCropNutrientUptake` run; the depletion throw was captured at step 52.
- Source-verified: `applyCropNutrientUptake`, `nutrientDemandForGddInterval`, `applyCropNutrientUptakeToCell`, grid-tick mineralisation.
