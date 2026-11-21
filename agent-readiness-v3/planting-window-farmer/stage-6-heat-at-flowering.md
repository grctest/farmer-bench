# Stage 6 — Heat at flowering

## Intended behavior

The timing specialist expects flowering heat to be priced by a **stage-specific** yield factor: the docs in `lat.md/crops#Planting timing and weather losses` cite `src/farmbench/engine/timing-curves.ts#floweringHeatFactor` and `#floweringHeatYieldFactor`. The calibrated `FLOWERING_HEAT_RULES` (`timing-curves.ts:432-454`) define distinct rules — corn >35 C at `VT_R1` losing 5–10%/day, soybean >35 C at `R1_R2` losing 3%/day after 4 hot days, small grains >32 C at `anthesis` losing 4%/day — so a planting date that pushes flowering into a hot window should have a graded, crop-specific cost.

## What works now

- A heat effect at flowering is live, but only as a **binary stand kill**: `src/farmbench/engine/agronomy.ts:957-965` sets `stage:'failed'`, `deathCause:'heat'` when `field.cropStand.stage === 'flowering'`, `localWeather.tMaxC >= (cropStand.upperTempC ?? 32) + 6`, and the last `thermalQuality` is already below 0.9. This is real state mutation and is the only flowering-heat consequence an agent can experience.
- The legacy curve `floweringHeatFactor` (`timing-curves.ts:231-242`) and the calibrated `floweringHeatYieldFactor` (`:457-475`) are correct, finite-bounded helpers with unit coverage.
- `get_field_status`/`buildObservation` expose `crop.stage` and GDD progress (`src/farmbench/engine/observe.ts:656-663`), so an agent can at least see that a stand has reached `flowering` and read daily `tMaxC` from `get_weather_forecast`.

## What is broken or missing now

1. **Both flowering-heat yield factors are dead code (PW-01 / PW-08, High→Medium).** A whole-repo caller trace: `floweringHeatFactor` is referenced only by `scripts/calibration-report.ts:82,477` and metamorphic-helper imports; `floweringHeatYieldFactor` only by `tests/unit/engine/calibrated-agronomy.test.ts:89-98`. No engine tick or settlement calls either. The published 3–10%/day penalties never reach yield.
2. **The live mechanic is a cliff, not a curve (PW-08, Medium).** `agronomy.ts:958-965` either leaves the stand untouched or kills it entirely; it ignores crop identity, `hotDays` persistence, and the published thresholds except as a `+6` offset on `upperTempC`. It also requires `thermalQuality < 0.9` from some other stress, so a heat wave on an otherwise perfect stand does nothing at all — the opposite of the intended "sustained high temperatures blast pollination".
3. **Stage vocabulary makes the calibrated helper unusable as written (PW-08, Medium).** `floweringHeatYieldFactor` returns 1 unless `stage === rule.stage` with rule stages `'VT_R1' | 'R1_R2' | 'anthesis'` (`timing-curves.ts:438,444,452`). Phenology's only reproductive stage is `'flowering'` (`src/farmbench/engine/phenology.ts:6-13`; `stageForGdd` at `:211-225`). Even if a developer wired the helper to `cropStand.stage` today, it would always return 1. A crop-specific sub-stage mapping (or rule-key alias) is required.
4. **No agent-visible heat-risk advisory.** There is no observation alert tying a forecast heat wave to a stand in the sensitive stage, so the specialist cannot steer planting to avoid it even descriptively.

## Exact fixes

- Map the existing `CropStage` to the calibrated rule stages in `src/farmbench/engine/timing-curves.ts` (e.g. `flowering` → `VT_R1` for corn, `R1_R2` for soybean, `anthesis` for spring grain) via a `calibratedFloweringStageFor(cropId, stage)` helper, so `floweringHeatYieldFactor` can be called meaningfully.
- In `src/farmbench/engine/agronomy.ts` around the flowering branch (`:957-965`), replace the binary kill with a daily multiplicative quality term: track consecutive `tMaxC > thresholdC` days on the stand (bounded field seam), call `floweringHeatYieldFactor(cropGroup, mappedStage, tMaxC, hotDays)`, and fold the result into `thermalQuality` via `dailyQualityProduct` (`src/farmbench/engine/phenology.ts#dailyQualityProduct`). Keep a hard-kill only for extreme, sustained values if desired, and publish `deathCause:'heat'` for that case.
- Add a `flowering_heat` alert in `src/farmbench/engine/observe.ts#buildObservation` when a stand is in/near the reproductive stage and the forecast crosses the crop threshold, with the expected yield factor — this is the planning signal a calendar specialist needs.
- Update `lat.md/crops#Planting timing and weather losses` to state which path is live once wired, so the docs stop advertising dead helpers.
