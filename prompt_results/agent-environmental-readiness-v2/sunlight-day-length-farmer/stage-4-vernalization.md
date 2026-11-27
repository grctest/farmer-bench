# Stage 4 — Vernalization

**Wired for one crop, but a soft proxy rather than a stem-extension gate.** Catalog data now reaches the stand, yet chilling is an elapsed-days × current-soil-temperature estimate applied as a continuous GDD multiplier; no observation exposes progress.

## Design intent

`lat.md/crops.md#Crop development` says thermal advance is gated by `vernalizationProgress` and tracks winter-crop chill. The persona expects winter/requirement crops to accumulate vernalization days and gate stem extension until satisfied.

## What works

- `crop.gdd.vernalization_included` from the catalog is read at stand creation (`crop-completion.ts:643-645`) and stored as `CropStand.vernalizationIncluded` (`phenology.ts:90-91,167-168`); `quarterlyCropGdd` uses `stand.vernalizationIncluded ?? cropId === 'winter_wheat'` (`agronomy.ts:523-525`) — so the flag is genuinely wired now, not dead catalog data.
- `chillingHoursSincePlanting` is called each tick with the stand's true planting day and live soil temperature (`agronomy.ts:526-536`), and `vernalizationProgress` returns a clamped 0..1 fraction (`phenology.ts#vernalizationProgress:645-659`).
- `effectiveGddForDay` multiplies thermal GDD by the vernalized fraction (`phenology.ts:714-732`), so insufficient chill slows development rather than being cosmetic.

## What is broken / missing for an AI agent

- `chillingHoursSincePlanting` computes `elapsedDays × 24 × hourlyRate` where `hourlyRate = soilTempC < 7 ? 1 : 0.15` (`agronomy.ts:485-507`, `CHILLING_SOIL_TEMP_C:463-464`). Today's soil temperature rescales the **entire elapsed history**; there is no integrated daily chill accumulator on the stand.
- `WINTER_WHEAT_CHILLING_HOURS = 600` is a hardcoded provisional constant (`agronomy.ts:138-139`); the requirement is not in the crop catalog or on the stand.
- `vernalizationProgress` is a continuous multiplier, not a discrete gate: `stageForGdd` (`phenology.ts:276-291`) has no `vernalized` flag or stem-extension threshold; a plant can reach `flowering` with a partial vernalized fraction.
- `vernalizationFraction` is a dead alias exported only through public barrels (`phenology.ts:683`; `public/engine.ts:888`), and no observation/alert exposes the fraction — the agent cannot see whether the requirement is met or plan around it.
- Only winter wheat publishes the flag; adding a requirement to another crop has no runtime effect because chill/requirement constants are wheat-specific.

## How to fix

Add `requiredChillingHours` and a bounded `chillingHoursAccumulated` to the crop catalog GDD block, `CropStandInput` and `CropStand` (`phenology.ts:56-118,152-178`), and integrate chill per night from soil temperature instead of rescaling elapsed days (`agronomy.ts:485-507`). Persist a `vernalized` flag and gate the `vegetative → flowering` transition explicitly in `advanceCropStandTick` (`phenology.ts:317-408`), keeping ungated crops byte-identical. Publish `vernalizationFraction`/`vernalized` through `FieldObservation` and an alert with an `enablingTool`, and add a seeded test flipping the gate at the published requirement.

Citations: [[lat.md/crops#Crop development]], [[lat.md/architecture#Rulesets and comparability]].
