# Findings and fixes — sunlight / day-length farmer

Original v2 source audit. All section-4 symbols were opened in the current tree and callers traced; runtime dispatcher probes were attempted but blocked by injected `EIO reading src/**` faults on every available Bun binary, so behavioral conclusions are source-verified and profit uses the committed `docs/reference/scripted-year-baseline.json`. No live model provider was invoked.

## Summary table

| ID | Severity | Finding | Stages |
|---|---|---|---|
| S-01 | **Critical** | Solar radiation is seeded and Ames-anchored but consumed only by energy enterprises/observation — no crop GDD or quality path reads it. | 1, 3, 6, 7 |
| S-02 | **Critical** | The only light/vernalization-sensitive crop (winter wheat, 1650 GDD, Aug–Oct window) cannot reach maturity within the March–February 365-day scored year. | 2, 7 |
| S-03 | **High** | No light/thermal lifecycle driver, scenario, or seed-1 counterfactual; day length cannot change published NAV. | 7 |
| S-04 | **High** | Vernalization is an elapsed-days × current-soil-temp proxy applied as a continuous multiplier; no integrated chill, no `vernalized` gate, no catalog requirement. | 4 |
| S-05 | **High** | Photoperiod is a one-way brake: `Math.min(1, …)` makes long days neutral, and only winter wheat is gated. | 5 |
| S-06 | Medium-High | No daylight/base-temp/GDD-target/vernalization/photoperiod observation; `get_planting_thermal_advice` is advertised in fallback JSON but unregistered. | 1, 5 |
| S-07 | Medium-High | Day length uses hardcoded latitude 42 instead of `AMES_ANCHOR.latitudeDeg = 42.03`; anchor latitude has no live consumer. | 1, 5 |
| S-08 | Medium | Observed `gddAccrued` is the bare-field accumulator, not stand GDD. | 6 |
| S-09 | Low | Dead/duplicate light helpers (`advanceStandDayWithClimate`, aliases) and stale `agronomy.ts.new` artifact. | 4, 5, 6 |

## S-01 — Critical — solar radiation never paces crop development

- **Evidence:** `DailyWeather.solarMj` is declared at `src/farmbench/engine/weather.ts:62`, generated with cloud coupling and Ames scaling at `:309-364`, and modified by regimes at `:992-1053,1401-1444`. Production readers are `diversified-enterprises.ts#solarEnergyKwh:101-108` and observation (`observe-views.ts:1005,1229`). `gddForDay` (`phenology.ts:253-274`), `effectiveGddForDay` (`:706-733`) and `quarterlyCropGdd` (`agronomy.ts:514-544`) consume temperature only. [[lat.md/weather#Daily weather]]
- **Why it blocks:** the persona's solar edge is zero — sunny vs overcast days change panel output and a readout, not flowering, quality or yield.
- **Fix:** add one canonical, bounded solar modifier consumed in `effectiveGddForDay` or as a `solarQuality` category in `dailyQualityProduct` (`phenology.ts:410-449`), derived from `amesSolarAnchorGapMm` (`calibrated-weather.ts:42-48`) and published sensitivities. Keep ungated crops byte-identical and the `weather` RNG stream isolated; add a seeded same-temperature/different-solar counterfactual.

## S-02 — Critical — the light-sensitive crop cannot mature in one scored year

- **Evidence:** `catalog/data/crops/winter_wheat.json:9,11-19` sets `vernalization_included: true`, `to_maturity_c_days: 1650`, base 0 °C, upper 25 °C, planting window Aug 25–Oct 5. `calendar.ts:31,105-116` fixes a March–February crop year; monthly normals (`weather.ts:156-173`) leave roughly 1200 seasonal thermal GDD before day 365, below `stageForGdd`'s 0.95 × 1650 ≈ 1568 maturity threshold (`phenology.ts:276-291`), with vernalization/photoperiod gating reducing it further. [[lat.md/core-primitives#Calendar]]
- **Why it blocks:** even a perfectly wired light model produces no saleable lot for the strategy to improve.
- **Fix:** lower the target / add a vernalized spring-planted sensitive crop / support bounded cross-year carry-over inside the horizon, then assert a seeded light-sensitive planting reaches `mature` and sells by day 365.

## S-03 — High — no light scenario or counterfactual; seed 1 unprofitable

- **Evidence:** `runner/lifecycle-drivers.ts:48-70,96-235` has no light/thermal driver; `runner/scenario-library.ts` has no light scenario. `docs/reference/scripted-year-baseline.json`: seed 1 `profitCents = -470673`, `profitable:false`; seeds 2/3 positive. `scripts/check-reference-year.ts:12-55` verifies flags but does not require every seed profitable. [[lat.md/runner-scripts#Lifecycle drivers]] [[lat.md/scoring#NAV and outcomes]]
- **Why it blocks:** no published band rewards the light-aware plan, and the persona's example seed cannot be made profitable by a light decision.
- **Fix:** add a `sunlight_thermal_year` driver + paired scenario with a NAV band and a light-vs-control counterfactual; rebalance fixed-cost/yield calibration for seed 1 or publish a calibrated-seed floor.

## S-04 — High — vernalization proxy, no hard gate

- **Evidence:** `agronomy.ts#chillingHoursSincePlanting:485-507` returns `elapsedDays × 24 × (soilTempC < 7 ? 1 : 0.15)` (`CHILLING_SOIL_TEMP_C:463-464`); `WINTER_WHEAT_CHILLING_HOURS = 600` is hardcoded (`:138-139`); `vernalizationProgress` (`phenology.ts:645-659`) is a continuous multiplier in `effectiveGddForDay:714-732`; `stageForGdd:276-291` has no `vernalized` flag. The catalog flag now reaches the stand (`crop-completion.ts:643-645`), but the requirement does not. [[lat.md/crops#Crop development]]
- **Why it blocks:** no discrete stem-extension gate, no agent-visible progress, and the chill history is not integrable.
- **Fix:** add `requiredChillingHours` to catalog + `CropStand`, integrate chill nightly from soil temperature, persist `vernalized`, and gate `vegetative → flowering`. Publish the fraction through `FieldObservation` with an enabling tool.

## S-05 — High — photoperiod can only delay, never accelerate

- **Evidence:** `photoperiodFactor` bounds to `1+sensitivity` (`phenology.ts:661-680`) but `effectiveGddForDay` applies `Math.min(1, …)` (`:724-731`); with `WINTER_WHEAT_CRITICAL_DAY_HOURS = 12` (`agronomy.ts:144-148`) all long days are neutral. Gating is reached only via `stand.vernalizationIncluded` (`agronomy.ts:523-525`) — no crop publishes photoperiod data, so short-day crops cannot respond. [[lat.md/crops#Crop development]]
- **Why it blocks:** planting to accelerate flowering into favourable light is impossible; day length is a one-way winter brake.
- **Fix:** allow the function's bounded ceiling for long-day crops while keeping ≤1 for short-day crops; add catalog `criticalDayLengthHours`, `photoperiodSensitivity` and `response`, replace the id/flag hardcode, and add bidirectional seeded tests.

## S-06 — Medium-High — thermal/light state not observable; phantom tool schema

- **Evidence:** `FieldObservation` (`observe.ts:124-192`) exposes `gddAccrued`, `solarMjToday`, `predictedFloweringDay`, but none of `dayLengthHours/baseTempC/upperTempC/gddTarget/gddFraction/vernalizationFraction/photoperiodFactor` (those keys exist only as accepted args in `input-schema-fallbacks.ts:106-117,552-587`). `get_planting_thermal_advice` is present in `input-schema-fallbacks.json` with `cropId/plantingDay` but has no `name:` registration in `src/farmbench/tools/**`. `get_crop_guide` reads the duplicate `ZONE_GDD_TARGETS` (`registry/observability.ts:737-750`). No light/thermal alert in `observe-alerts.ts:738-880`. [[lat.md/tool-domains#Schema fallbacks]]
- **Why it blocks:** the agent cannot see gates before committing planting, and may call an advertised tool that does not exist.
- **Fix:** extend `FieldObservation` + `buildObservationContext` with the missing fields, add a `lightThermalAlerts()` source naming `plant_field`, register or remove `get_planting_thermal_advice`, and add `get_climate` to the fallback JSON.

## S-07 — Medium-High — day length not anchored to the calibrated station

- **Evidence:** `dayLengthHours` is correct astronomy (`agronomy.ts:466-483`) but always called with `DAYLIGHT_LATITUDE_DEG = 42` (`agronomy.ts:141-142,538`); `AMES_ANCHOR.latitudeDeg = 42.03` (`calibrated-weather.ts:17-30`) has no live consumer, although its solar value now drives `clearSkySolarMj` (`weather.ts:309-316`). [[lat.md/validity#Calibration and performance]]
- **Why it blocks:** small systematic day-length error and no field-location awareness; daylight bands cannot be validated against the station.
- **Fix:** pass `AMES_ANCHOR.latitudeDeg` (or a field/season location value) into `quarterlyCropGdd`, retire the duplicate constant, add a solstice/equinox band test.

## S-08 — Medium — observed GDD is the wrong accumulator

- **Evidence:** `observe-views.ts:1146` copies `field.gddAccrued`; `agronomy.ts:707-710,815` increments it even for bare fields; stand settlement spreads the prior field (`crop-completion.ts:636-674`). The stage-driving value is `stand.gddAccrued` (`phenology.ts:356-364`). [[lat.md/crops#Crop development]]
- **Why it blocks:** the agent's progress estimate can be far off after a bare or replanted field.
- **Fix:** publish `standGddAccrued`/`gddFraction`, and either reset/stop the field accumulator or rename the observation.

## S-09 — Low — dead/duplicate helpers and stale artifact

- **Evidence:** `advanceStandDayWithClimate` (`phenology.ts:735-785`) and `advanceStandDay` are not called by the live season; `vernalizationFraction`/`daylightResponseFactor` (`phenology.ts:683-685`) are unused aliases. `src/farmbench/engine/agronomy.ts.new` duplicates the module but is excluded by `tsconfig.json#include` (`src/**/*.ts`).
- **Why it blocks:** future wiring can target the wrong entry point; audits can mistake stale code for current behavior.
- **Fix:** delete or route the duplicates through `quarterlyCropGdd → effectiveGddForDay → advanceCropStandTick`, and remove `agronomy.ts.new`.

## Resolved since the prior audit (verified in current source)

- Catalog vernalization flag is no longer dead: read at stand creation, `crop-completion.ts:643-645`, consumed in `agronomy.ts:523-525`.
- Solar generation is seeded/cloud-coupled and Ames-anchored, and `solarMjToday` is observed: `weather.ts:309-364`, `observe-views.ts:1005,1229`. (Crop-development consumption still missing — S-01.)
- `get_field_status` is a real tool: `registry/observability.ts:181-190` (prior audit called it unregistered).
- `predictedFloweringDay` is derived and published: `phenology.ts:12-33,227-230`, `observe-views.ts:1295-1297`.
- Fallback schemas now contain `dayLengthHours`, `solarMj`, `gddTarget`, `vernalizationFraction`, `photoperiodFactor` keys: `input-schema-fallbacks.ts:106-117` (but not as outputs and with a phantom tool — S-06).
- Profitability flags are verified bidirectionally against recomputed profit with a published floor: `scripts/check-reference-year.ts:12-55`; seeds 2–3 are profitable, seed 1 remains unprofitable (S-03).

## Recommended fix order

1. **S-01, S-02** — make solar consequential for crop development and make a light-sensitive crop financeable inside the horizon; otherwise no agent edge exists.
2. **S-04, S-05** — replace the chill proxy/soft gate and make photoperiod data-driven and bidirectional; keep ungated crops byte-identical.
3. **S-06, S-07, S-08** — expose the full light/thermal state, anchor latitude, correct the observed GDD number, and remove the phantom tool.
4. **S-03** — add the light driver/counterfactual and rebalance seed-1 economics.
5. **S-09** — collapse dead helpers and remove the stale `agronomy.ts.new` artifact.
