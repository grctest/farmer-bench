# Findings and fixes — sunlight / day-length farmer

Source-first v2 re-audit. Every section-4 symbol was opened in the current tree and its callers traced. `[source-verified]` marks file/symbol evidence; `[runtime-probed]` marks probes I actually executed with Node 26 type-stripping (`bun` is not installed). No live model provider was invoked; no source, `lat.md/`, golden or reference artifacts were changed.

## Summary table

| ID | Severity | Finding | Stages |
|---|---|---|---|
| S-01 | **Critical** | Solar radiation is seeded/Ames-anchored but consumed only by energy enterprises and observation — no crop GDD or quality path reads it. | 1, 3, 6, 7 |
| S-02 | **Critical** | The only vernalization/light-sensitive crop cannot mature in the 365-day scored year (249 of 1650 GDD by day 365 from a day-250 sowing). | 2, 7 |
| S-03 | **High** | Photoperiod is a one-way brake (`Math.min(1, …)`) with hardcoded critical hours/sensitivity and no catalog response class. | 1, 5 |
| S-04 | **High** | Vernalization is a continuous progress multiplier with no discrete gate, a hardcoded 600 h requirement and an elapsed-days fallback. | 4 |
| S-05 | **High** | All shipped seeds unprofitable; the lens counterfactual injects 160 vs 60 bu/ac rather than varying light/thermal inputs. | 7 |
| S-06 | Medium-High | Light/thermal state absent from `FieldObservation`; `get_planting_thermal_advice` phantom; `get_climate` missing from fallback schema. | 1, 2 |
| S-07 | Medium-High | Day length uses latitude 42 instead of `AMES_ANCHOR.latitudeDeg = 42.03`; anchor has no day-length consumer. | 1, 5 |
| S-08 | Medium | Observed `gddAccrued` is the bare-field accumulator, not stand GDD. | 6 |
| S-09 | Low | Dead/duplicate light helpers (`advanceStandDay*`, `agronomy.ts.new`) provide wrong wiring targets. | 3, 6 |

## S-01 — Critical — solar never paces crop development

- **Evidence [source-verified]:** `DailyWeather.solarMj` (`weather.ts:62`) is generated with cloud attenuation and Ames scaling (`weather.ts#clearSkySolarMj:310-316`, `#dailyWeather:355-364`); production readers are `diversified-enterprises.ts#solarEnergyKwh` and `observe-views.ts:1455,1845`. `gddForDay` (`phenology.ts:407-430`), `effectiveGddForDay` (`:988-1015`) and `quarterlyCropGdd` (`agronomy.ts:687-725`) consume temperature only.
- **Why it blocks:** the persona's entire edge is zero — sunny vs overcast days change panel output and a readout, not flowering, quality or yield.
- **Fix:** add a canonical bounded solar modifier from `amesSolarAnchorGapMm` (`calibrated-weather.ts:44-49`) consumed by `effectiveGddForDay` or `dailyQualityProduct` (`phenology.ts:673-711`); keep ungated crops byte-identical, isolate the `weather` RNG stream, and add a same-temperature/different-solar seeded counterfactual.

## S-02 — Critical — light-sensitive crop cannot mature in-year

- **Evidence [runtime-probed]:** seed `"1"` winter wheat (base 0/upper 25) accumulates 249 GDD from run day 250 to 365, 471 from day 230; `stageForGdd(249,1650) = vegetative` (flowering 825, maturity ≈1568). [source-verified] crop catalog `winter_wheat.json` sets `vernalization_included: true`, `to_maturity_c_days: 1650`, an Aug–Oct window.
- **Why it blocks:** no saleable lot exists for a light strategy to improve inside the horizon.
- **Fix:** lower the target, add a vernalized spring-planted sensitive crop, or support bounded cross-year carry-over; assert a seeded light-sensitive planting reaches `mature` and sells by day 365.

## S-03 — High — photoperiod can only delay

- **Evidence [source-verified]:** `photoperiodFactor` bounds to `1 + sensitivity` (`phenology.ts:944-962`), but `effectiveGddForDay` clamps with `Math.min(1, …)` (`:1006-1013`). `WINTER_WHEAT_CRITICAL_DAY_HOURS = 12`, `WINTER_WHEAT_PHOTOPERIOD_SENSITIVITY = 0.5` (`agronomy.ts:185-188`); gating only via `vernalizationIncluded || cropId === 'winter_wheat'` (`agronomy.ts:703-705`). [runtime-probed] day length at the hardcoded latitude spans 8.93–15.07 h, so long days are always clamped neutral.
- **Fix:** allow the bounded ceiling for catalog-declared long-day crops; add catalog response class and critical hours; publish the factor.

## S-04 — High — vernalization proxy without a hard gate

- **Evidence [source-verified]:** nightly delta `24 × (soilTemp < 7 ? 1 : 0.15)` (`agronomy.ts:1494-1501`), persisted in `stand.vernalizationHours` (`phenology.ts:605-611`); `vernalizationProgress` used as a continuous multiplier (`phenology.ts:996-1014`); `stageForGdd` has no `vernalized` flag (`:432-447`); `WINTER_WHEAT_CHILLING_HOURS = 600` hardcoded (`agronomy.ts:179`) and reused for every vernalizing crop by `get_field_status` (`observability.ts:893-917`); fallback `chillingHoursSincePlanting` is `elapsedDays × 24 × hourlyRate` (`agronomy.ts:677-679`).
- **Fix:** catalog requirement on `CropStand`, persist a `vernalized` boolean, gate `vegetative → flowering`, retire the elapsed-days fallback.

## S-05 — High — no light-driven profit proof

- **Evidence [runtime-probed from artifact]:** `docs/reference/scripted-year-baseline.json` attempts: seed 1 −20,105,289¢, seed 2 −26,548,381¢, seed 3 −13,077,812¢, all `profitable:false`. [source-verified] lens counterfactual `cropLens('sunlight-day-length-farmer', 'growing crops yield', 160, 60, ['long-days','short-days'])` (`lifecycle-drivers-environmental.ts:744-747`) → `cropTransform` (`:272-304`) injects a fixed corn stand at 160/60 bu/ac.
- **Fix:** real light/thermal driver + paired scenario with a NAV band; rebalance seed economics.

## S-06 — Medium-High — perception/schema gaps

- **Evidence [source-verified]:** `FieldObservation` (`observe.ts:702-824`) lacks day length, latitude, base/upper temp, GDD target/fraction, vernalization fraction and photoperiod factor, though those keys exist in `input-schema-fallbacks.ts:377-384,1015-1045`. `get_planting_thermal_advice` appears only in `input-schema-fallbacks.json#tools` (no handler in `src/**`). `get_climate` is registered (`advanced-systems.ts:1794`) but absent from the fallback JSON. `getCropGuide` uses `ZONE_GDD_TARGETS` (`observability.ts:1487`).
- **Fix:** extend the observation, register/remove the phantom tool, add `get_climate` to the fallback JSON, delegate the guide to the catalog.

## S-07 — Medium-High — day length not anchored

- **Evidence [source-verified]:** `dayLengthHours` is correct astronomy (`agronomy.ts:641-656`) but always called with `DAYLIGHT_LATITUDE_DEG = 42` (`:182,719`); `AMES_ANCHOR.latitudeDeg = 42.03` (`calibrated-weather.ts:20`) is unused by that path, though its solar value drives `clearSkySolarMj`.
- **Fix:** pass the anchor latitude (or a field location) and add solstice/equinox bands.

## S-08 — Medium — wrong observed GDD

- **Evidence [source-verified]:** `observe-views.ts:1619` copies `field.gddAccrued`; `agronomy.ts:941-944,1059` increments it even for bare fields; the stage driver is `stand.gddAccrued` (`phenology.ts:601`).
- **Fix:** publish `standGddAccrued`/`gddFraction`.

## S-09 — Low — duplicate/dead helpers

- **Evidence [source-verified]:** `advanceStandDay` / `advanceStandDayWithClimate` (`phenology.ts:533-554,1018-1068`) have no live callers; `vernalizationFraction`/`daylightResponseFactor` (`:964-967`) are unused aliases; `src/farmbench/engine/agronomy.ts.new` duplicates the module.
- **Fix:** route through `quarterlyCropGdd → effectiveGddForDay → advanceCropStandTick` or delete; remove the `.new` artifact.

## Resolved since the prior audit (verified in current source)

- Chill is now cumulative and irreversible (`phenology.ts:605-611`, `agronomy.ts:1494-1501`) rather than a pure elapsed-days proxy.
- `get_field_status` is registered (`observability.ts:435`) and publishes vernalization progress/satisfaction (`:890-928`).
- `predictedFloweringDay` is derived and published (`phenology.ts:23-50`, `observe-views.ts:2026-2028`).
- Solar generation is seeded/cloud-coupled and Ames-anchored and `solarMjToday` is observed (`weather.ts:309-364`, `observe-views.ts:1845`).
- Reference profitability flags are bidirectionally checked, but all three seeds are now unprofitable (S-05).

## Recommended fix order

1. **S-01, S-02** — make solar consequential and make a light-sensitive crop financeable in-year.
2. **S-03, S-04** — data-driven bidirectional photoperiod and a hard vernalization gate.
3. **S-06, S-07, S-08** — perception/schema parity, anchor latitude, correct GDD readout.
4. **S-05** — real light driver and counterfactual, seed economics.
5. **S-09** — collapse duplicates.
