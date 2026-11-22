# Stage 4 — Vernalization

Do winter/requirement crops accumulate vernalization and gate stem extension until satisfied? **Partly, and only for winter wheat.** `vernalizationProgress` is real and is wired through `effectiveGddForDay` into the running season, but the implementation is a crude elapsed-days × current-soil-temperature proxy, not an integrated chill history; it is a proportional GDD multiplier rather than a discrete stem-extension gate; and the catalog's own vernalization flag is never consulted by the engine. [[lat.md/crops#Crop development]]

## What works

- `vernalizationProgress(chillingHours, requiredChillingHours)` (`src/farmbench/engine/phenology.ts:576-589`) returns `clamp(chilling/required, 0, 1)` and is genuinely used: `effectiveGddForDay` (`:636-663`) multiplies thermal GDD by the vernalized fraction, and `quarterlyCropGdd` (`src/farmbench/engine/agronomy.ts:468-496`) passes `chillingHoursSincePlanting(...) / WINTER_WHEAT_CHILLING_HOURS` for winter wheat on every tick. The reduced GDD then changes stand stage (`:294`) and quality — a real state mutation.
- `chillingHoursSincePlanting` (`agronomy.ts:440-461`) exists and reads `field.soil.temperatureC` (`agronomy.ts:729`). `WINTER_WHEAT_CHILLING_HOURS = 600` (`agronomy.ts:127`) and `CHILLING_SOIL_TEMP_C = 7` (`agronomy.ts:418`) are published constants. [[lat.md/crops#Crop development]]
- The catalog marks winter wheat with `gdd.vernalization_included: true` and other crops `false` (`src/farmbench/catalog/data/crops/winter_wheat.json:9`); `assertCanonicalGddUnits` and the schema validate the GDD block ([[lat.md/catalog-loaders#Calendar, crops, varieties]]).

## What is broken or missing for an AI agent

- **F-02 — only one crop is gated, via a hardcode.** `quarterlyCropGdd` bypasses gating for every crop except `cropId === 'winter_wheat'` (`agronomy.ts:477`). The catalog's `vernalization_included` flag is consumed only by catalog schema/key code (`catalog/schemas.ts:162`, `catalog/crops.ts:45`) and never by the engine, so adding a vernalization requirement to another crop in catalog data would have no effect. There is no `requiredChillingHours` field on `CropStand` (`phenology.ts:26-58`).
- **F-05 — the chill accumulator is not an integrated history.** `chillingHoursSincePlanting` computes `elapsedDays * 24 * hourlyRate`, where `hourlyRate` is `1` if *today's* soil temperature <7 °C else `0.15` (`agronomy.ts:458-460`). A single warm day retroactively rescales all previous chill; a single cold day inflates it. Real vernalization needs a running sum of hourly cold exposure, which this proxy does not track. Constants (`600` h, `7 °C`) are provisional ([[lat.md/validity#Calibration and performance]]).
- **F-05 — no discrete gate.** The persona expects stem extension to be *blocked* until vernalization is satisfied; instead `effectiveGddForDay` scales GDD continuously (a stand with 50% chill still advances at half rate). Stage labels remain cosmetic with respect to a hard vernalization threshold; there is no `vernalized` flag or `stem_extension_blocked` state.
- **F-06/F-08 — nothing surfaces or tests it for the agent.** No observation field or alert reports vernalization progress; `advanceStandDayWithClimate` (the helper that would take chilling inputs, `phenology.ts:666-716`) has zero callers, so the only live caller is the hardcoded winter-wheat branch. An agent cannot verify "vernalization satisfied before flowering."

## How to fix

1. Add `requiredChillingHours` (and photoperiod fields) to the crop catalog GDD block and to `CropStand`; replace `stand.cropId !== 'winter_wheat'` (`agronomy.ts:477`) with a data-driven check on those fields so any requirement crop is gated.
2. Replace `chillingHoursSincePlanting` with a bounded per-stand accumulator updated each tick from soil temperature (hourly-rate × hours elapsing that tick), persisted on the stand; keep `vernalizationProgress` as the fraction reader. Add a seeded test that a winter with 600 accumulated chill hours flips a `vernalized` flag and unlocks stem extension.
3. Add a hard (or clearly documented soft) gate for stem extension at the `vegetative → flowering` boundary in `stageForGdd`/`advanceCropStandTick`, and expose `vernalizationProgress` in `FieldObservation` and an alert in `buildObservation`.

## Evidence

Source-verified: `phenology.ts:26-58,576-589,636-663,666-716`; `agronomy.ts:127,418,440-461,468-496,729`; `catalog/data/crops/winter_wheat.json:9`; `catalog/schemas.ts:162`; `catalog/crops.ts:45`; `observe.ts:173-190,885-1338`. Runtime probe unavailable (environment EIO), see folder README.
