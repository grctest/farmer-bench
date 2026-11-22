# Stage 4 — Impact bands

The persona expects the dome's magnitude band to impose real stress on development, flowering, and yield. There is a live, generic heat-stress channel that reaches yield, but it is not the calibrated dome band, it is not stage-specific, and all stage-specific heat helpers are dead — one of them with a stage vocabulary that could never match live crop state.

## What works

- Generic heat damage is real: `heatStressFactor` (`src/farmbench/engine/yield.ts:58-67`) returns `1-(tMaxC-thresholdC)/10` above the threshold; `agronomy.ts:891-898` computes `thermalQuality` from it and `phenology.ts:341-379` folds it into `dailyQualityProduct`, which `advanceFieldCrop` accumulates (`crop-completion.ts:1326-1373`). Harvest then uses `biologicalYield(stand.yieldPotentialPerAcre, stand.cumulativeQuality)` (`crop-completion.ts:786-818`), so hot days do reduce harvested bushels. [[lat.md/crops#Crops and soil#Yield and harvest]]
- A separate fatal heat gate exists: a `flowering` stand with `tMaxC >= upperTempC + 6` and a prior `thermalQuality < 0.9` is marked `stage:'failed'` with `deathCause:'heat'` (`agronomy.ts:1099-1107,1109-1122`), which makes replant possible through the existing `failed`-stand path.
- Calibrated stage rules are defined in code: `FLOWERING_HEAT_RULES` gives corn 5–10%/day above 35 °C at `VT_R1`, soybean 3%/day above 35 °C for ≥4 hot days at `R1_R2`, and small grains 4%/day above 32 °C at `anthesis` (`timing-curves.ts:425-454`); `floweringHeatYieldFactor` implements them (`:457-475`). [[lat.md/crops#Crops and soil#Planting timing and weather losses]]

## What is broken or missing for an AI agent

- **The dome's band is not applied.** `CALIBRATED_EXTREMES[heat_dome].severityBands.cornPollinationLossPerDay = [0.05,0.1]` (`calibrated-weather.ts:261-270`) has no reader; `extremeSeverityMidpoint` (`:328-340`) is called only by tests. The live `heatStressFactor` is a generic per-day curve keyed to `upperTempC` (corn/soybean `upper_c = 30`, not 35), so it cannot reproduce the 5–10%/day-at-35 °C band.
- **Flowering is not special.** `thermalQuality` is computed identically for every stage (`agronomy.ts:891-898`); nothing gates heat damage by `cropStand.stage === 'flowering'`. The helpers that would do this are dead: `floweringHeatFactor` (`timing-curves.ts:231-242`) has no callers; `floweringHeatYieldFactor` (`:457-475`) is referenced only by `tests/unit/engine/calibrated-agronomy.test.ts:15,89-98`.
- **Latent vocabulary bug makes the helper a no-op even if wired.** `FLOWERING_HEAT_RULES` stage strings are `VT_R1`/`R1_R2`/`anthesis` (`timing-curves.ts:432-454`), but `CropStage` is `planted|emergence|vegetative|flowering|grain_fill|mature|failed` (`phenology.ts:6-13`) and the live kill gate tests `'flowering'` (`agronomy.ts:1100`). Passing `stand.stage` to `floweringHeatYieldFactor` would always hit its `stage !== rule.stage` early return (`timing-curves.ts:470`) and yield 1.
- **No hot-day counter exists in production.** The helper takes a `hotDays` argument (`timing-curves.ts:461`) that no caller computes; there is no 48-hour/several-day accumulator on the field/stand seam.
- **Fatal gate is single-day and event-free.** `agronomy.ts:1099-1107` checks only the current day's `tMaxC` and a prior quality reading; its comment says "Consecutive extreme heat" but no consecutive-day state is read. It is unrelated to `heat_wave`/`heat_dome` and to the 35 °C trigger.
- **Magnitude never reaches money.** `EVENT_MAGNITUDES` has `heat_wave` but not `heat_dome` (`events-breadth.ts:15-45`); `eventLossCents` (`:109-121`) is called only for `fire` in `events.ts:147-170` and for machinery-linked non-crop claims in `non-crop-insurance.ts:475-494`, so heat severity never prices a loss.

## How to fix

- Add `hotDaysAbove35C` (bounded, reset after a cool day) and `domePollinationLossPct` to the crop-stand seam, computed in `createAgronomySystem` from `localWeather.tMaxC`.
- Call `floweringHeatYieldFactor` from the agronomy quality fold for `corn`/`soybean`/`small_grain`, first changing `FLOWERING_HEAT_RULES[*].stage` to the live `CropStage` value `flowering`; route its output into `thermalQuality` or a new `heatPollinationQuality` channel that `dailyQualityProduct` honors, using `extremeSeverityMidpoint('heat_dome', 'cornPollinationLossPerDay')` as the cross-check.
- Replace the single-day kill gate at `agronomy.ts:1099-1107` with `hotDaysAbove35C >= 5 && isEventActive(state.events, 'heat_dome', tick)` so the catalogued dome, not an arbitrary 36 °C day, kills flowering stands.
- Add a `heat_dome` key to `EVENT_MAGNITUDES` and route `eventMagnitude`/`eventLossCents` through the dome's severity band when it settles a claim; add a seeded integration test comparing cumulative quality and harvested bushels in dome vs control runs.

## Evidence

Source-verified: `calibrated-weather.ts:261-270,328-340`; `yield.ts:58-67`; `agronomy.ts:891-898,1099-1122,1136-1151`; `phenology.ts:6-13,341-379`; `crop-completion.ts:786-818,1326-1373`; `timing-curves.ts:231-242,425-475`; `tests/unit/engine/calibrated-agronomy.test.ts:15,89-98`; `events-breadth.ts:15-121`; `events.ts:147-170`; `non-crop-insurance.ts:475-494`; `catalog/data/crops/corn.json`, `soybean.json`.
