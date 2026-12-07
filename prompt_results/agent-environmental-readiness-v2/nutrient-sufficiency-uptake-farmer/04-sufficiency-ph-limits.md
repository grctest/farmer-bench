# Stage 4 — Sufficiency and pH limits on growth

Do suboptimal pools or pH really reduce growth and yield?

## What is supposed to happen

`lat.md/crops.md` → "Soil" / "Yield and harvest": `nutrientSufficiency` and
`phQualityFactor` convert soil state into growth limits; Liebig `min` means one
short nutrient cannot be masked by another; pH outside 6.0-7.0 drags quality.

## What the code does

- `src/farmbench/engine/soil.ts#nutrientSufficiency(actual, potential)` returns
  `demand === 0 ? 1 : min(1, actual/demand)`.
- `src/farmbench/engine/soil.ts#phQualityFactor(ph)` is 1 inside `[6,7]`, falling
  linearly to a floor of 0.7 at pH 5 or 8.
- `applyCropNutrientUptake` builds per-nutrient sufficiency: N uses
  `nitrogenStressFactor((uptake + fixation) / potential)` while P/K use
  `nutrientSufficiency(uptake + fixation, potential)`
  (crop-nutrients.ts:258-264). The result is the Liebig `min` across nutrients
  times burn factors times `nitrogenFruitSetFactor`
  (crop-nutrients.ts:300-314).
- The pH factor is applied again as a separate multiplier in
  `src/farmbench/engine/agronomy.ts` line 2012 inside `createAgronomySystem`:
  `nutrientQuality: cropNutrients.nutrientQuality * phQualityFactor(soil.ph)`.

## What works

- Both limits are live in settlement, not advisory: `nutrientQuality` and the pH
  factor fold into the daily quality product (`dailyQualityProduct` in
  `src/farmbench/engine/phenology.ts`) which multiplies into harvest.
- P/K genuinely use Liebig `min`, so a P surplus cannot hide a K shortage.
- pH correction via `applyLime` moves pH toward 6.8 and therefore raises the
  factor on the same path.

## Gaps for an AI agent

- **Mixed sufficiency semantics.** N is clamped through `nitrogenStressFactor`
  while P/K go through `nutrientSufficiency`; the two agree numerically for
  positive demand but differ at `demand == 0` (N returns 1 via the ratio guard,
  P/K return 1 via the `demand === 0` branch). More importantly, the N channel
  is the only one with a dedicated "stress" identity, so a future change to one
  silently bends the Liebig `min` (finding N-03).
- **Zero-demand reads as perfect sufficiency.** A stand with no potential uptake
  at a stage reports sufficiency 1 for every nutrient, which can make an
  untested crop look healthy.
- **Burn factors can cancel fertilization gains.** `burnFactorsForSoil`
  (`src/farmbench/engine/spatial-nutrients-spray-health.ts`, re-used by
  crop-nutrients.ts:287) cuts quality when soil N greatly exceeds demand, so
  over-applying to lift sufficiency can lower the final product. The burn
  thresholds live in the spatial module, not next to the sufficiency code
  (finding N-04).
- **pH penalty saturates at 0.7**; below pH 5 or above pH 8 there is no further
  loss, so the marginal value of lime is misrepresented at the extremes
  (finding N-05b).

## Fix direction

- Use one sufficiency function for all three nutrients and document the
  zero-demand convention once.
- Co-locate burn thresholds with the sufficiency computation.
