# Findings and fixes — sunlight / day-length farmer

Source-first v2 re-audit against the **current** source. `[source-verified]` = current-tree file/symbol evidence; `[runtime-probed]` = probes executed with Node 26 type-stripping (no `bun`); `[committed-artifact]` = checked-in reference file. No live provider; no source/`lat.md/`/golden/reference changes. Findings that no longer reproduce are explicitly marked **RESOLVED** in the last section.

## Summary table

| ID | Severity | Finding | Status | Stages |
|---|---|---|---|---|
| S-01 | **Critical** | Solar never paces crop development | OPEN | 1,3,6,7 |
| S-02 | **Critical** | Light-sensitive crop cannot mature in-year | OPEN | 2,7 |
| S-03 | **High** | Photoperiod is a one-way brake | OPEN | 1,5 |
| S-04 | **High** | Vernalization has no hard stage gate | OPEN | 4 |
| S-05 | **High** | No light-driven profit proof | OPEN | 7 |
| S-06 | **Medium-High** | Perception/schema gaps | OPEN | 1,2 |
| S-07 | **Medium-High** | Day length not anchored | OPEN | 1,5 |
| S-08 | **Medium** | Observed GDD is the wrong accumulator | OPEN | 6 |
| S-09 | **Low** | Dead/duplicate light helpers | OPEN | 3,6 |

## S-01 — Critical — Solar never paces crop development (OPEN)

- **Evidence [source-verified]:** DailyWeather.solarMj (`weather.ts#dailyWeather:319-364`) is consumed only by `diversified-enterprises.ts#solarEnergyKwh` and observation; `gddForDay`/`effectiveGddForDay`/`quarterlyCropGdd` read temperature only.
- **Why it blocks:** The persona edge is zero — sunny vs overcast changes panel output and a readout, not flowering, quality or yield.
- **Fix:** Add a bounded, catalog-declared solar modifier consumed by `effectiveGddForDay` or `dailyQualityProduct`, isolating the weather RNG stream.

## S-02 — Critical — Light-sensitive crop cannot mature in-year (OPEN)

- **Evidence [runtime-probed]:** Seed "1" winter wheat (base 0/upper 25, target 1650) accumulates 249 GDD from day 250 and 471 from day 230; `stageForGdd(249,1650)=vegetative` (flowering 825). [source-verified] `winter_wheat.json` sets vernalization, 1650 GDD, Aug–Oct window, year_offset 1.
- **Why it blocks:** No saleable lot exists for a light strategy to improve inside the horizon.
- **Fix:** Lower the target, add a vernalized spring-planted sensitive crop, or support bounded cross-year carry-over.

## S-03 — High — Photoperiod is a one-way brake (OPEN)

- **Evidence [source-verified]:** `photoperiodFactor` bounds to `1+sensitivity` (`phenology.ts:944-962`) but `effectiveGddForDay` clamps `Math.min(1,…)` (`:1003-1013`); critical hours/sensitivity hardcoded (`agronomy.ts:185-188`).
- **Why it blocks:** Long days can never accelerate flowering; only short-day delay exists.
- **Fix:** Allow the bounded ceiling for catalog-declared long-day crops; add a catalog response class and critical hours; publish the factor.

## S-04 — High — Vernalization has no hard stage gate (OPEN)

- **Evidence [source-verified]:** Chill is cumulative (`agronomy.ts:1494-1501`); `vernalizationProgress` is a continuous multiplier (`:996-1014`); `stageForGdd` has no `vernalized` flag (`:433-447`); 600 h hardcoded and an elapsed-days fallback remain.
- **Why it blocks:** A satisfied boolean is published but never blocks stem extension.
- **Fix:** Persist a catalog-derived `vernalized` boolean on `CropStand` and gate `vegetative → flowering`; retire the elapsed-days fallback.

## S-05 — High — No light-driven profit proof (OPEN)

- **Evidence [committed-artifact]:** Seeds 1/2/3 all `profitable:false`; `cropLens("sunlight-day-length-farmer", …, 160, 60, …)` injects 160 vs 60 bu/ac (`runner/lifecycle-drivers-environmental.ts:744-747`).
- **Why it blocks:** The counterfactual prices a yield the engine never produced from light.
- **Fix:** Real light driver + paired scenario with a NAV band; rebalance seed economics.

## S-06 — Medium-High — Perception/schema gaps (OPEN)

- **Evidence [source-verified]:** `FieldObservation` lacks day length, latitude, base/upper temp, GDD target/fraction, vernalization fraction and photoperiod factor; `get_planting_thermal_advice` is only in fallback JSON (no handler); `get_climate` registered but absent from it.
- **Why it blocks:** An agent cannot read light inputs or call the advice tool before committing.
- **Fix:** Extend observation, register/remove the phantom tool, add `get_climate` to fallback JSON.

## S-07 — Medium-High — Day length not anchored (OPEN)

- **Evidence [runtime-probed]:** `dayLengthHours` is correct astronomy (`agronomy.ts:641-656`) but always called with `DAYLIGHT_LATITUDE_DEG=42` (`:719`); `AMES_ANCHOR.latitudeDeg=42.03` unused; range 8.93–15.07 h at both.
- **Why it blocks:** The anchor is decorative for light; field location cannot change day length.
- **Fix:** Pass the anchor latitude (or field location) and add solstice/equinox bands.

## S-08 — Medium — Observed GDD is the wrong accumulator (OPEN)

- **Evidence [source-verified]:** `observe-views.ts:1653` copies `field.gddAccrued`; `agronomy.ts:941-944,1059` increments it even for bare fields; the stage driver is `stand.gddAccrued`.
- **Why it blocks:** An agent pacing by published GDD reads field heat, not stand development.
- **Fix:** Publish `standGddAccrued`/`gddFraction`.

## S-09 — Low — Dead/duplicate light helpers (OPEN)

- **Evidence [source-verified]:** `advanceStandDay*`, `vernalizationFraction`/`daylightResponseFactor` aliases have no live callers; `agronomy.ts.new` duplicates the module.
- **Why it blocks:** Wrong wiring targets invite patching dead code.
- **Fix:** Route through `quarterlyCropGdd → effectiveGddForDay → advanceCropStandTick` or delete; remove the `.new` artifact.
## Previously reported — now resolved (verified in current source)

- Chill is cumulative and irreversible (`phenology.ts:605-611`, `agronomy.ts:1494-1501`) rather than a pure elapsed-days proxy.
- `get_field_status` is registered and publishes `vernalizationProgress`/`vernalizationSatisfied` (`observability.ts:899-925`).
- Predicted flowering day is derived and published (`phenology.ts:23-50`, `observe-views.ts:2070-2072`).
- Solar generation is seeded/cloud-coupled/Ames-anchored and `solarMjToday` is observed (`weather.ts#dailyWeather`, `observe-views.ts:1845`).

## Recommended fix order

1. S-01, S-02 — make solar consequential and a light-sensitive crop financeable in-year.
2. S-03, S-04 — data-driven bidirectional photoperiod and a hard vernalization gate.
3. S-06, S-07, S-08 — perception/schema parity, anchor latitude, correct GDD readout.
4. S-05 — real light driver and counterfactual, seed economics.
5. S-09 — collapse duplicates.
