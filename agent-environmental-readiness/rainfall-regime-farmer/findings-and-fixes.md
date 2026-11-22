# Findings and fixes — rainfall-regime farmer

Severity-ranked findings from a source-verified audit of the calibrated-precipitation operational loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`, the tool registry, the schema-fallback table, work-order settlement, and the committed reference-year artifact. The intended fixed-seed dispatcher/driver and CLI probes could not run because this environment injects `EIO reading ...` failures on many `src/**` files for every available `bun` binary; no live model provider was used. Profit findings rest on `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Calibrated precipitation generator is dead code: `AMES_ANCHOR`, `WET_DRY_MARKOV`, `PRECIPITATION_GAMMA`, `gammaPrecipMm`, `wetProbability` are test/re-export-only; `dailyWeather` emits from legacy monthly normals. | 2–4, 7 |
| F-02 | **Critical** | A single-year run is pinned to `yearIndex 0`, forced to `'neutral'`; `get_climate` returns an empty regime and the wet regime never activates. | 1, 2, 7 |
| F-03 | **High** | No realized-rain accumulator or anchor readout; `amesPrecipitationAnchorGapMm` is a 154 mm constant difference used only by tests, so no gap is detectable in play. | 1, 3 |
| F-04 | **High** | Daily wet/dry spells come from a 5-day Gaussian smoother (~40% wet days vs 27.9% anchor); `coherentRegimeSequence` is multi-year and dead; no daily whiplash or Markov state. | 4 |
| F-05 | Medium-High | `get_weather_forecast` / `forecastWeatherWithConfidence` ARE reachable (resolves the prompt's missing-file concern), but forecast truth is legacy rain and confidence is heuristic, not Gamma-derived. | 1, 2, 7 |
| F-06 | Medium-High | Rain → trafficability / water-stress / yield physics are live but use legacy rain; wet-soil gates read static `soil.saturation` (drown-out unreachable) and the trafficability reason is dead. | 5, 6 |
| F-07 | Medium | Calibration inconsistencies: wet multiplier 1.35 vs 1.45, unconfirmed Markov direction, spatial/Gamma helpers unwired, and `validateDailyWeather` has no caller. | 2, 4 |
| F-08 | **Critical** | No fixed seed profitable; no rainfall-specific driver or score band; even a perfect rain play cannot move NAV under fixed costs. | 7 |
| F-09 | Info (works) | Orientation reads, forecast tool reachability, single-source `weatherForRunDay`, live rain → soil → stress → yield/settlement physics, 1460-tick clock, dual-basis scoring. | all |

---

## F-01 — Critical — calibrated precipitation generator is dead code

- **Evidence:** `AMES_ANCHOR` (`src/farmbench/engine/calibrated-weather.ts:17-30`), `WET_DRY_MARKOV` (`:112-122`), `PRECIPITATION_GAMMA` (`:143-146`), `gammaPrecipMm` (`:160-181`), `wetProbability` (`:125-134`), `meteorologicalSeasonForMonth` (`:48-58`), `coherentRegimeSequence` (`:85-101`), `amesPrecipitationAnchorGapMm` (`:38-40`) have no production callers. The only references outside `calibrated-weather.ts` are `tests/unit/engine/calibrated-weather.test.ts` and two re-exports in `src/farmbench/engine/weather.ts:9-13`. The file header (`calibrated-weather.ts:1-7`) explicitly says the live generator "keeps its seeded legacy path; these tables are the calibrated targets used by the band tests and scenario toggles." [[lat.md/weather#Weather and climate#Daily weather]] documents them as if live.
- **Live path:** `dailyWeather` (`weather.ts:103-148`) computes `precipMm = (normal.precip / daysInMonth) * rainIntensity` from `MONTHLY_NORMALS` (`:72-89`) with `rainIntensity = 4*(0.6+0.4*u2)/1.28` (`:123-126`), max multiplier ≈3.125 → hard daily ceilings ≈8.3 mm (Apr), ≈10.6 mm (May), ≈12.0 mm (Jun). No Markov state, no Gamma draw, no anchor. [[lat.md/design-decisions#Design decisions#Determinism]]
- **Effect:** the persona's entire edge — calibrated rain bands, seasonal anchor, spell structure — is inert. Rain still matters through legacy channels (F-06), but the calibrated structure that was supposed to create the edge does not exist in play.
- **Fix:** replace the rain-occurrence/amount branch of `dailyWeather` (`weather.ts:121-126`) with a seeded two-state chain driven by `wetProbability(meteorologicalSeasonForMonth(month), previousDayWet)` and `gammaPrecipMm(band, seed, day)` amounts; persist `previousDayWet` on the weather seam so days chain; preserve the `weather` RNG stream and bit-identical replay for unchanged domains. Route the re-exports through the real generator or delete them so one live path exists. Add a seeded integration test (not just a helper unit test) asserting a season lands near the 101.8-wet-day anchor and that at least one wet-day amount exceeds 25 mm.

## F-02 — Critical — single-year runs are forced neutral; no regime to read

- **Evidence:** `advanceClimateState` returns `climate` unchanged when `clock.yearIndex === 0 && active === undefined` (`weather.ts:554-580`); `climateRegimeForYear(seed, 0)` returns `'neutral'` unconditionally (`weather.ts:410`). `get_climate` then reports `regime: null, history: [], definition: null` (`src/farmbench/tools/registry/advanced-systems.ts:1614-1645`). `weatherForRunDay` calls `applyClimateRegime(regional, 'neutral')` in year 0 (`weather.ts:956-971`), a no-op on precipitation.
- **Effect:** the wet precipitation multiplier (1.45 at `weather.ts:624-629`) and the persisted-regime path (`applyClimateRegimeState`, `:923-946`) never apply to the scored 365-day season. The agent cannot "read the forecast regime" because there is none, and the descriptor on `get_climate` admits it.
- **Fix:** allow a scenario/regime override for single-year runs (e.g. a `rainfall_regime` scenario setting threading a `ClimateRegimeState` into opening state), while keeping the canonical golden opening neutral. Make `get_climate` report the selected regime and catalog definition, and add `enablingTool` context so the agent can plan around it.

## F-03 — High — no realized-rain accumulator or anchor gap in play

- **Evidence:** `amesPrecipitationAnchorGapMm` (`calibrated-weather.ts:38-40`) returns `AMES_ANCHOR.annualPrecipitationMm (959) − LIVE_NORMAL_ANNUAL_PRECIP_MM (805) = 154` — a difference of two literals, with its only caller the unit test (`tests/unit/engine/calibrated-weather.test.ts:49-50`). No `seasonPrecipMm`/`rainMmLast24h`/`rainMmLast48h` exists on `FieldObservation` (`src/farmbench/engine/observe.ts:173-190`) or field state; `buildObservation` has no precipitation alert source (`observe.ts:936-973`).
- **Effect:** the agent cannot detect a gap or attribute soil wetness to a rain event; no enabling tool points at a rainfall action. [[lat.md/tool-domains#Tool domains#Schema fallbacks]] means a generated schema cannot surface an unexposed value.
- **Fix:** add a bounded per-field rain accumulator fed by `weatherForRunDay` in the agronomy tick (`agronomy.ts:515,694-702`); expose the four rain fields plus `amesAnchorGapMm` in `FieldObservation`; re-point the gap function to accept realized millimeters pro-rated to day of year; add a `rainGapAlert()` to `buildObservation` with `enablingTool`.

## F-04 — High — spell sequencing is a Gaussian smoother, not a Markov chain

- **Evidence:** `dailyWeather` wet occurrence is `persistentNormal(seed, day, 'rain-occurrence') > RAIN_SCORE_THRESHOLD` (`weather.ts:121-122,93`), where `persistentNormal` (`:902-917`) is a 5-day weighted normal (weights 1, 0.65, …, normalized by `sqrt(Σw²)`). It is a standard-normal threshold around 0.253 → roughly 40% wet days, versus the anchor's `101.8/365 ≈ 27.9%` (`calibrated-weather.ts:26`). `coherentRegimeSequence`/`isWhiplashSequence` (`calibrated-weather.ts:68-101`) operate on `WeatherRegime = 'wet'|'normal'|'dry'` annual labels, not daily spells, are not called by `climateRegimeSequence` (`weather.ts:429-443`), and are test-only. `meteorologicalSeasonForMonth` (`:48-58`) and `convectiveRainCorrelation`/`SPATIAL_WEATHER_CORRELATION` (`:186-200`) are likewise unwired; `fieldWeather` uses an independent per-field `precipFactor` (`weather.ts:366`).
- **Fix:** implement the two-state Markov chain in the live generator (F-01), persist and publish `previousDayWet`/`wetStreakDays`/`dryStreakDays`/`meteorologicalSeason`/`pWetTomorrow`, add an intra-season whiplash check, and use `convectiveRainCorrelation` in `fieldWeather` so nearby fields share a band. Add a seeded regression near 101.8 wet days and no implausible daily flips.

## F-05 — Medium-High — forecast reachable but forecasts the wrong structure

- **Evidence:** `forecastWeatherWithConfidence` is defined at `weather.ts:289-317` and imported by `src/farmbench/tools/registry/observe.ts:59`; `get_weather_forecast` is registered at `observe.ts:412-493` (seed requirement `:438`, forecast build `:452-455`, sensor tightening `:461,475-482`). `input-schema-fallbacks.json` exposes `days`/`field_id`; `toolArgSchema` (`input-schema-fallbacks.ts:249-264`) types `days` as a number. **This resolves the prompt's concern: confidence forecasting is reachable despite no `forecastWeather.ts`.** However, `forecastWeather` (`weather.ts:233-286`) adds `pNoise = normal(...)*errorScale*20` to `dailyWeather` truth, and confidence uses `forecastErrorScale = 0.05 + 0.12*horizon` (`weather.ts:857-860`, `:296-297`) with ±1.28σ bands (`:863-875`) — nothing from `PRECIPITATION_GAMMA`.
- **Fix:** once F-01 lands, make the forecast truth calibrated and derive precip intervals from Gamma quantiles; extend the tool to return the Markov/anchor fields from F-02/F-04 so the forecast communicates the regime rather than noise about the legacy normals.

## F-06 — Medium-High — physics live but on legacy rain; wet gates unreachable

- **Evidence:** rain reaches state through `updateSoilWithFlux` (`agronomy.ts:694-702`), runoff (`:704-712`), tile blowout (`:584-590`), pollination (`:741`), grain quality (`crop-quality.ts:35-58`), trafficability (`agronomy.ts:789-799` → `soil.ts:448-456`) and water stress (`agronomy.ts:1127` → `soil.ts:438-445` → `yield.ts:40,103`). These are genuine mutations, not no-ops. But `soil.saturation` is a texture constant 0.415–0.51 (`soil.ts:88-130,198`) never recomputed by `updateSoilWithFlux`, so the drown-out gate `saturation >= 0.99` (`agronomy.ts:1058`) can never fire. `soilTrafficabilityReason` (`soil.ts:322-326`, alias `:342`) has no caller. [[lat.md/crops#Crops and soil#Soil]]
- **Fix:** compute dynamic water-filled pore space at each wet-soil gate (or reuse `isTrafficable`'s `fraction`); return `soilTrafficabilityReason` from `get_field_status` and work-order rejections; add a rain-band work-order advisory with `enablingTool`. Keep `weatherForRunDay` as the single weather source so F-01 propagates automatically.

## F-07 — Medium — uncalibrated and duplicated mechanics

- **Evidence:** wet precipitation multiplier is 1.35 in `CLIMATE_REGIME_SHAPE.wet` (`weather.ts:472-478`, used by `applyClimateRegimeState` `:932-944`) but 1.45 hard-coded in `applyClimateRegime` (`weather.ts:624-629`). `WET_DRY_MARKOV`'s P(wet|wet)/P(wet|dry) ordering is "provisional ... flagged for source confirmation" (`calibrated-weather.ts:105-111`). `CALIBRATED_EXTREMES` and `COMPOUND_DISASTER_CAMPAIGNS` are "all provisional magnitudes" (`weather.ts:1001-1004`). `validateDailyWeather` (`weather.ts:198-230`) has no production caller, so generated days are never range- or calibration-checked.
- **Fix:** reconcile the two wet multipliers to one source of truth; confirm the Markov convention against the Plan 29 source before wiring; call `validateDailyWeather` on each generated day; add calibration bands asserting the generated season respects the anchor wet-day count and annual total within the published 10% tolerance. [[lat.md/validity#Validity#Calibration and performance]]

## F-08 — Critical — no profitable seed; rain cannot move the score

- **Evidence:** `docs/reference/scripted-year-baseline.json`: profitCents −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, all `profitable:false`, one harvested lot. `README.md:3-7` and [[lat.md/validity-evidence#Validity evidence#Baselines]] state fixed costs/yields need external calibration and no profitability floor is enforced. Lifecycle drivers are only `noop_loop`, `null`, `scripted_farm_year`, `crops_only` (`src/farmbench/runner/lifecycle-drivers.ts:34-37,74-81`) — no rainfall-regime scenario. Because F-01/F-03 make the regime invisible to state and settlement, no rain-based decision can change NAV.
- **Fix:** after F-01–F-07, add a `rainfall_regime` driver with wet/dry fixed-seed variants and publish its score band; add a counterfactual assertion that calibrated rain beats neutral rain on realized NAV/yield; rebalance fixed draw/rent/capital or yields with external data and enforce a published profitability floor in `scripts/check-reference-year.ts` and the V-gates.

## F-09 — Info (verified working, no fix required)

- `get_field_status` / `get_fields` reads (`observe.ts:173-190,667-707`; `observability.ts#observabilityToolEntries`) and `get_climate` reachability (`advanced-systems.ts:1614-1645,1720`).
- `get_weather_forecast` reachability and confidence output (`observe.ts:59,412-493`; `weather.ts:289-317`), with `days`/`field_id` in the fallback schema (`input-schema-fallbacks.json`, `input-schema-fallbacks.ts:249-264`).
- Single-source regime-aware weather (`weatherForRunDay`, `weather.ts:956-971`) consumed by agronomy, livestock and husbandry; live per-tick soil-water write-back, trafficability and water stress (`agronomy.ts:515,694-702,789-799,1127`).
- Real rain-driven physics: tile blowout (`agronomy.ts:584-590`), runoff (`:704-712`), pollination (`:741`), lodging (`yield.ts:281-312`), grain quality (`crop-quality.ts:35-58`).
- Deterministic 4-phase/365-day clock (1460 ticks; `clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`) and dual-basis scoring (`scoring.ts#scoreFarmRun`).

## Recommended fix order

1. **F-01, F-02** — wire the calibrated Markov/Gamma generator into `dailyWeather` and give single-year runs a selectable regime; without these there is no rainfall structure to perceive or exploit.
2. **F-03, F-04** — add the rain accumulator/anchor-gap readout and expose Markov/spell state, so the new structure is observable and measurable.
3. **F-05, F-06** — make forecasts/reporting reflect the calibrated structure, make wet gates use dynamic water, and surface reasons and `enablingTool` paths so an agent can act before fieldwork.
4. **F-07** — resolve calibration inconsistencies (multipliers, transition convention, validation) before publication.
5. **F-08** — add a rainfall-regime driver/counterfactual, rebalance economics with external data, and enforce a profitability floor; verify a rain-aware agent beats a naive planter on seed 1 once runtime probes are available.
