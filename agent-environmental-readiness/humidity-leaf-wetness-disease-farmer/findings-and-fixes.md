# Findings and fixes — humidity–leaf-wetness–disease farmer

Severity-ranked findings from a source-verified audit of the humidity→leaf-wetness→disease operational loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`. The intended fixed-seed dispatcher/driver probe could not run because this environment injects probabilistic `EIO reading ...` / `Input/output error` on `src/**` files for every available `bun` binary; no live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Humidity-driven disease helpers are dead code; live pressure is a seed/field hash. | 3, 4, 7 |
| F-02 | **Critical** | Both `leafWetnessHours` callers omit humidity → neutral 65% always used. | 2, 3 |
| F-03 | **Critical** | No fixed seed profitable; no wetness/disease driver; pressure cannot move NAV. | 7 |
| F-04 | **High** | No humidity/wetness/infection-pressure state or observation; orientation blind. | 1, 3, 4 |
| F-05 | **High** | Scout→spray loop settles real state but never mutates disease pressure; `sprayedRecently` permanently true. | 5 |
| F-06 | Medium-High | Disease settlement exists only for potato (rain/temp) and wheat/barley (inverse quality); corn/soybean profiles inert. | 4, 5, 7 |
| F-07 | Medium | Greenhouse humidity settles real loss but drifts by mode, not weather; lat.md doc note is stale. | 6 |
| F-08 | Info (works) | Humidity generation/validation/forecasts, greenhouse factor, scout gating, spray settlement, 1460-tick clock, dual-basis scoring. | all |

---

## F-01 — Critical — humidity-driven disease helpers are dead code

- **Evidence:** `leafWetnessHours` (`src/farmbench/engine/pests.ts:228-253`) and `diseaseInfectionPressure` (`:259-295`) are referenced in production only by `pestDailyGrowth` (`:427-472`, itself uncalled) and `pestDegreeDayPressure` (`:298-319`, itself uncalled). Outside `pests.ts`, their only references are `tests/property/engine/agronomy-environment-depth.test.ts:6-7,102-137`. `diseaseSeverityYieldFactor` (`yield.ts:335-346`) has no caller anywhere. `diseaseInfectionPressure`'s only caller is `pestDegreeDayPressure:311`. Live pressure instead comes from `pestPressureComponents` (`agronomy.ts:305-345`), whose disease term is a name hash + day/daysPlanted ramp (`:316-339`) with `fungicideEfficacy: 0` (`:342`). `fieldPestQuality` (`agronomy.ts:348-415`) and the agronomy quality fold (`:928-961`) consume that hash. [[lat.md/precision-agronomy#Precision agronomy#Pest pressure]]
- **Effect:** the persona's entire edge is inert; humid/wet weather cannot lower quality except through the unrelated potato blight path.
- **Fix:** make the agronomy night tick call the real chain: for each susceptible stand, `leafWetnessHours({...localWeather, humidityPct: localWeather.relativeHumidityPct})` → `diseaseInfectionPressure({profile, degreeDays: stand.gddAccrued, leafWetnessHours, inoculum: rotation})`, persist `infectionPressure`, and feed it into `fieldPestQuality`/`pestPressureComponents` in place of the hash disease term. Delete or clearly mark as legacy the unwired `pestDailyGrowth`/`pestDegreeDayPressure`/`diseaseSeverityYieldFactor` so there is one live curve. Add a seeded integration test (not just a helper unit test) asserting a humid/wet arm has lower `cumulativeQuality` than a dry arm.

## F-02 — Critical — humidity dropped at the wetness boundary

- **Evidence:** `leafWetnessHours` has an optional `humidityPct` used in `dewHours = min(10, dewGap * humidity * 1.5)` (`pests.ts:232,249-251`). Both production calls omit it: `pestDailyGrowth` (`pests.ts:454-458`) and `pestEpidemiologyAdvice` (`tools/registry/field-work.ts:1423-1427`). The fallback is a literal `?? 65` (`pests.ts:249`) duplicating `NEUTRAL_RELATIVE_HUMIDITY_PCT = 65` (`weather.ts:44`). Yet `fieldWeather` returns `...weather` and so carries `relativeHumidityPct` (`weather.ts:348-394`, spread at `:386`), and `dailyWeather` always generates it (`:133-147`).
- **Effect:** even after F-01 is wired, dew-driven wetness would be pinned to neutral humidity; the real RH generator has no disease consumer.
- **Fix:** pass `humidityPct: weather.relativeHumidityPct` at `field-work.ts:1423-1427` and add a `humidityPct` input to `pestDailyGrowth` supplied by the agronomy tick's `localWeather`. Import `NEUTRAL_RELATIVE_HUMIDITY_PCT` in `pests.ts` instead of the literal 65. Add a property assertion that dew hours rise with humidity at fixed rain.

## F-03 — Critical — no profitable seed; pressure cannot move NAV

- **Evidence:** `docs/reference/scripted-year-baseline.json`: profitCents −5,634,594 / −5,100,325 / −4,928,778 (seeds 1/2/3), `profitable:false` all, one harvested lot. `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] confirm no profitability floor. `src/farmbench/runner/lifecycle-drivers.ts`, `scenario-library.ts`, `personas.ts` contain no humidity/leaf-wetness/disease scenario (only a livestock disease shock at `scenario-library.ts:290`). With F-01/F-04, the agent's pressure never reaches `scoreFarmRun`.
- **Effect:** a correct disease-weather policy is indistinguishable from neglect in the score; the persona cannot "turn a profit" on any shipped seed.
- **Fix:** add a `disease_wetness_response` driver/scenario with a published score band; add a humid-vs-dry NAV counterfactual; rebalance fixed costs/yields and enforce a profitability floor in `scripts/check-reference-year.ts` and the V-gates ([[lat.md/validity#Publication gates]]). Re-probe seed 1 once runtime EIO is resolved.

## F-04 — High — no wetness/pressure state or observation

- **Evidence:** `FieldObservation` (`observe.ts:173-190`) and `get_field_status` rows (`tools/registry/observability.ts:158-195`) contain soil water/temp/GDD/stage but no RH, wetness, or pressure. `buildObservation` has no weather section and its alert sources (`observe.ts:885-969`, assembled at `:936-969`) include `greenhouseAlerts` but no field-disease alert. `get_climate` returns only regime/history/definition (`advanced-systems.ts:1614-1645`). No `leafWetnessHours`/`infectionPressure` field exists on the field or stand seam (`state/field-state.ts`). [[lat.md/tools#Agent tools#Observations]]
- **Effect:** the agent cannot see the signal it is supposed to trade on before it reaches yield; wetness only appears as a number inside paid `scout_field` output.
- **Fix:** extend `FieldObservation` + `get_field_status` + `get_climate` with observed RH, `leafWetnessHours`, `infectionPressure`, and `rainMmLast24h`; add `fieldDiseaseAlerts()` to `buildObservation` with `enablingTool:'scout_field'`/`'spray_field'`. Back these with a bounded per-field wetness accumulator written in the night tick.

## F-05 — High — treatment settles real state but never mutates disease pressure

- **Evidence:** `scout_field` stores a `treatment` decision in `scoutingHistory` (`field-work.ts:598-635`); `spray_field` is gated by `sprayThresholdBlock` (`:95-136`, 45-day scout freshness at `:89`, resistance gate `:92`) and `createSprayWorkOrder` binds/queues (`registry-work-orders.ts:883+`); `applySprayWorkOrderCore` debits inventory, posts the ledger, increments `sprayApplications`, and sets REI (`crop-operations.ts:451-520,653-669`). But `pestPressureComponents` passes `fungicideEfficacy: 0` (`agronomy.ts:340-342`), so the tracked pressure never falls; quality is merely reset by the `sprayedRecently` branch (`agronomy.ts:379-399`). `sprayedRecently` advertises 21 days (`agronomy.ts:185`) but checks any completed spray ever (`:194-199`). The scout's `pressure` is `1 − quality` (`field-work.ts:1434`), not wetness.
- **Effect:** the scout→spray loop is functional but decides on hash pressure and leaves no observable drop in disease; one early spray can keep quality high all season.
- **Fix:** feed persisted `infectionPressure` into `pestEpidemiologyAdvice`'s `pressure` and `pestTreatmentDecision`; add `fungicideEfficacy` into the agronomy pressure update and persist the post-spray value; implement the real 21-day window in `sprayedRecently` using `completedClock`.

## F-06 — Medium-High — disease settlement only for potato and wheat/barley

- **Evidence:** `crop-completion.ts:960-993` special-cases only `winter_wheat`/`barley` (Fusarium, pressure = `1 − cumulativeQuality`, `:974`) and `potato` (pressure = `field.cropQuality.blightPressure`, `:984`) through `fusariumTimingAdjustment`/`potatoBlightTimingAdjustment` (`crop-quality.ts:730-780`). Potato blight pressure uses temperature + precipitation only (`crop-quality.ts:32-71`). Gray leaf spot and white mould profiles (`pests.ts:123-152`) have no harvest path; `diseaseSeverityYieldFactor` (`yield.ts:335`) is unwired.
- **Effect:** the persona's corn/soybean wetness strategy has no payoff even if F-01–F-05 land.
- **Fix:** route disease pressure into `diseaseSeverityYieldFactor` for corn/soybean at harvest using each profile's `maxYieldLossPct`, and extend the timing-adjustment pattern so a well-timed fungicide is graded; keep the product→disease mapping in data rather than `productId.includes('fungicide')` string checks.

## F-07 — Medium — greenhouse humidity settles, but drift is mode-driven and doc note is stale

- **Evidence:** `greenhouseDiseaseFactor` (`greenhouse-climate.ts:108-121`) is wired into `fieldPestQuality` (`agronomy.ts:954-956`) and divides quality (`agronomy.ts:372-373`), so humidity really lowers yield. `advanceGreenhouseNight` runs on owner-only farms (`labor-system.ts:554,588-598`). But humidity drift uses only mode, not outside RH: `clamp(40,98, humidityPct + (vent ? -6 : +5))` (`greenhouse-climate.ts:157-168`), so a closed house always ramps to 98 within ~6 nights. [[lat.md/crops#Crops and soil#Greenhouse climate and IPM]] still claims the night pass is behind an owner-only early return and the factor does not reach settlement — both false in current source.
- **Effect:** weather humidity has no influence under cover; a humid rainy spell is indistinguishable from a dry one once the greenhouse is closed.
- **Fix:** couple seam humidity to outside RH with an infiltration term in `advanceGreenhouseNight`; add `targetHumidityPct` to `setGreenhouseClimate` and the `manage_greenhouse` fallback keys; add a two-house divergence regression test; update the stale lat.md note.

## F-08 — Info (verified working, no fix required)

- `relativeHumidityForDay` is non-neutral and variable with an isolated RNG coordinate (`weather.ts:157-188`); `dailyWeather` writes it (`:133-147`); validation (`:190-193,229`) and forecasts (`:289-316`) include it.
- `fieldWeather` preserves RH (`:348-394`); `get_weather_forecast` exposes a humidity point and confidence band (`tools/registry/observe.ts:412-480`).
- `greenhouseDiseaseFactor` settles real quality loss (`greenhouse-climate.ts:108-121`; `agronomy.ts:954-956`); `manage_greenhouse` status publishes humidity and diseaseFactor (`tools/registry/greenhouse.ts:116-140`); `greenhouseAlerts` reaches observations (`observe.ts:962`).
- Scout storage, spray threshold gate, spray work-order binding and settlement (`field-work.ts:95-136,598-668`; `registry-work-orders.ts:883+`; `crop-operations.ts:451-520`).
- 1460-tick four-phase clock (`clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`) and dual-basis scoring (`scoring.ts#scoreFarmRun`). [[lat.md/simulation#Phase clock]]

## Recommended fix order

1. **F-01, F-02** — wire the real wetness→infection chain into the agronomy tick and pass real humidity; the loop cannot function without these.
2. **F-04** — persist wetness/pressure state and publish it through orientation tools and alerts so an agent can perceive the signal.
3. **F-05, F-06** — make treatment reduce pressure and give the persona's crops a real harvest payoff; fix `sprayedRecently`'s missing window.
4. **F-07** — couple greenhouse humidity to weather and correct the stale doc note.
5. **F-03** — rebalance economics, enforce a profitability floor, and publish a wetness-response driver; verify with a seed-1 probe once injected EIO is resolved.
