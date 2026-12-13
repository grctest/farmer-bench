# Stage 2 - Shell quality: does `eggShellQualityMultiplier` change the payable price?

## What the loop needs

Better shells (fewer cracks, correct calcium/age/molt management) should raise the egg check through a live multiplier, and worse shells should lower it.

## Source trace

`src/farmbench/tools/livestock/registry-livestock-sales.ts#eggShellQualityMultiplier` (lines 253-300):

- flock basis: bird-weighted mean `shellQualityPct` over laying batches, clamped 0.5-1.0;
- lot floor: `eggLotShellMultiplier(grade)` - `B` 0.6, `C` 0.5, otherwise 1 (lines 245-250);
- contamination floor: `1 - eggLotContaminationShare` per lot;
- final `max(0.25, min(1, min(flock, lot)))` capped by contamination.

Live caller: `registry-livestock-sales.ts:662` -> `settlementStageMultiplier` (1242) -> `baseRevenueCents` (1254-1257) -> cash. The result echoes the multiplier (1590).

Production-side shell effects: `src/farmbench/engine/poultry.ts#layerLayMultiplier` (642-655) multiplies egg accrual by `shellQualityPct/100`, and forced molt lowers shell quality by 6 points (`poultry.ts:624`).

## What works

Shell quality is live on both the quantity and the price: a weaker shell lays fewer saleable eggs and cuts the per-unit price. A contaminated lot is floored regardless of a premium grade.

## What is broken or missing

- Because shell quality already prices the flock average, and the lot grade prices it again through `eggLotShellMultiplier`, a B-graded lot carries a second shell penalty on top of the canonical grade discount (see Stage 3, F-19-01).
- The flock average is applied even when the sale draws only from a specific stored lot; with no laying flock the fallback is 1 (documented), so a sold-out flock's old eggs keep their lot grade.

## Fix

Keep one shell authority: either the flock-based stage or the lot-grade table, and document the compounding if both are intended.
