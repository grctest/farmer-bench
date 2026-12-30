# 02 — Yield and protein setup

## What the persona needs

Before harvest, the agent needs to know that the season's growing quality and the nitrogen program will produce a saleable test weight and protein band, and that those two measurements are actually derived from the stand rather than a constant.

## Docs intent

- [[crops.md#Yield and harvest]]: `yieldPotential` is the pre-stress ceiling (catalog max yield × soil class × planting fitness × seed quality × population); `biologicalYield` folds the stand's accumulated daily quality product onto it.
- [[crops.md#Crop quality and rotation memory]]: grain test weight is realized from the crop's published grain-handling band and stand quality.
- [[nutrient-herd-detail.md#Uptake shapes]]: `applyCropNutrientUptake` draws nitrogen over thermal time; `barleyProteinPctFromNitrogen` is the N→protein response surface.

## Source trace

- `yieldPotential` ([yield.ts:20](/workspace/farmer-bench/src/farmbench/engine/yield.ts:20)) takes **no** quality input; quality enters through `biologicalYield(potential, dailyQualityProduct)` ([yield.ts:32](/workspace/farmer-bench/src/farmbench/engine/yield.ts:32)) at harvest.
- `grainTestWeightBand(cropId, cumulativeQuality)` ([crop-quality.ts:2936](/workspace/farmer-bench/src/farmbench/engine/crop-quality.ts:2936)) derives `base - 2 + quality*6` from the crop's catalog `test_weight_lb_per_bu` and sets `minTestWeightLbPerBu = base - 2` and `topGradeFloorLbPerBu = min(58, band.max)`.
- `harvestTestWeightLbPerBu` ([crop-completion.ts:578](/workspace/farmer-bench/src/farmbench/engine/crop-completion.ts:578)) is the harvest consumer of the same band; `crop-completion-harvest.ts:1471` stores it on the lot and feeds `harvestGradeForCrop`.
- The catalog band for barley is `48–48 lb/bu` ([grain-handling.json](/workspace/farmer-bench/src/farmbench/catalog/data/grain-handling.json)) so `base = 48`, `minTestWeight = 46`, `topFloor = 48`.
- `grainMoistureBandsForCrop('barley')` returns `gradeCeilingPct 13`, `safeMaxPct 13`, `dryingGatePct 13.5`.

## Fixed-seed runtime evidence (`--seed 1`)

Probe `probe-quality-chain.ts` (pure helpers, no state):

- `grainTestWeightBand('barley', 0.95)` → `{testWeightLbPerBu: 51.7, minTestWeightLbPerBu: 46, topGradeFloorLbPerBu: 48}`.
- `grainTestWeightBand('barley', 0.15)` → `{testWeightLbPerBu: 46.9, minTestWeightLbPerBu: 46, topGradeFloorLbPerBu: 48}`.
- `harvestGradeForCrop(barley, moisture 12, testWeight 51.7)` → `US No. 1`; the same at 46.9 → `US No. 2`.
- So the stand's `cumulativeQuality` does move the realized test weight and flips the grade between US No. 1 and US No. 2.

## What works

- The test-weight band is genuinely derived from the stand's `cumulativeQuality` and is consumed by `harvestGrade` through `harvestGradeForCrop`.
- Yield and quality are separable: `yieldPotential` is the pre-stress ceiling and `biologicalYield` applies the season's daily-quality product (crops.md documents this exactly).

## What is broken or missing for an agent

1. **`light test weight` is unreachable from the live ladder (Medium).** `grainTestWeightBand` floors its derived value at `base - 2 = minTestWeightLbPerBu` exactly, while `harvestGrade` only reports `light test weight` when `testWeight < minTestWeight`. Because quality is clamped to `[0, 1]`, `derived >= min` always, so the 8% `light test weight` haircut in `GRADE_DISCOUNTS` is dead for every grain crop (probe: quality 0.15 gives 46.9 vs floor 46). A low-quality barley lot can only fall to US No. 2 (2% haircut). Fix: let the derived band span below the floor (e.g. `base - 3 + quality*6`, or raise the floor) so a light-test-weight lot is actually achievable from state.
2. **Test weight has no independent score path (Low).** For barley, the realized ladder collapses to US No. 1 vs US No. 2 only; US No. 1 and US No. 2 differ by 2% of the market quote. If the persona's edge is test-weight discrimination, the second tier is narrow but real.
3. **`yieldPotential` is not quality-calibrated (documented, not a defect).** The prompt asks whether it is "calibrated with quality, not yield alone"; in this codebase yield is calibrated from soil/planting/seed/population and quality is applied at `biologicalYield`. Do not add a second quality multiplier to `yieldPotential` — it would double-count the daily quality product.

## Status

- Evidence class: `runtime-probed` + `source-verified`.
- Outcome: **working for US No. 1 / US No. 2**; the `light test weight` tier is unreachable.
