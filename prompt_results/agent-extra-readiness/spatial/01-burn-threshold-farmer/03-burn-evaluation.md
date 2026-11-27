# Stage 3 — Burn evaluation

Question: drive `burnFactorsForSoil` with an over-rate pass — do per-cell burns match the scalar path?

## Source-verified single authority

The earlier audit's headline defect is **fixed in the current tree**. `src/farmbench/engine/spatial/kernels.ts#nutrientCellTick:134-176` calls `burnFactorsForSoil({...})` at `:155` and uses its `burnFactor`, `phosphorusBurn` and `potassiumBurn` at `:167-174`. The comment at `:152-154` explicitly records removal of the former local `2.5x/10x` constants. The scalar path calls the same helper at `src/farmbench/engine/crop-nutrients.ts:292`.

Live caller chain for the grid kernel: `nutrientCellTick ← grid-tick.ts#updateDirtyChunks:599 ← applyGridTickToState:930 ← src/farmbench/engine/agronomy.ts` agronomy slot ← `runTick` (`tick.ts#CANONICAL_SYSTEM_ORDER`). Scalar chain: `burnFactorsForSoil ← crop-nutrients.ts:292 ← #applyCropNutrientUptake ← agronomy yield`.

## Runtime probe [runtime-probed]

`pure.ts` compared both functions at identical ratios (demand N=100 kg/ha, soil N = ratio × demand):

| N ratio | scalar `burnFactor` | grid `burnFactorN` | scalar quality | grid `nutrientQuality` |
|---|---|---|---|---|
| 1.0 | 1 | 1 | 1 | 1 |
| 1.4 | 1 | 1 | 1 | 1 |
| 1.6 | 0.95 | 0.95 | 0.95 | 0.95 |
| 2.5 | 0.725 | 0.725 | 0.725 | 0.725 |
| 3.0 | 0.60 | 0.60 | 0.60 | 0.60 |
| 5.0 | 0.30 | 0.30 | 0.30 | 0.30 |

Spray parity also holds: `sprayDamageForDeposit` at 2× label = 0.20 and `sprayDepositCell` at 2× = 0.20; at 1.2× both are 0.

## Verdict

**Works [source-verified + runtime-probed].** Per-cell thresholds are identical to legacy scalars, including slope and floor. The remaining defect is not the curve but what feeds it (F1: no tool-driven N reaches the cell raster).

## Fix

No curve change. Add a regression test over ratios 1.0–5.0 comparing `nutrientCellTick().burnFactorN` to `burnFactorsForSoil().burnFactor`, and use the same test for P/K with the 1500 kg/ha floor.
