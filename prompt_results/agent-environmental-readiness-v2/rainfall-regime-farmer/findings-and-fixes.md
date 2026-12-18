# Findings and fixes — rainfall regime (source-verified re-run)

Severity-ranked, **source-verified** unless labelled otherwise. This run is
static: no test suite, no 365-day simulation and no model provider were run, and
the fixed-seed dispatcher probe was skipped per operator instruction. **No
finding is runtime-probed.** The prior report in this folder is used only as a
historical baseline; every baseline finding was re-decided against current `src/`.

**Counts: 0 Critical, 5 High, 8 Medium, 3 Low.**

## Baseline reconciliation (prior `findings-and-fixes.md`)

| Id | Baseline title | Status now |
|---|---|---|
| H1 | Forecast ignores the active climate regime | **Still present** (+ field/year args ignored) |
| H2 | Generator normal total (805 mm) below the anchor (959 mm) | **Still present** |
| M1 | No season-scale regime/precipitation outlook tool | **Still present** (elevated to High H3) |
| M2 | Forecast rows omit band and spell structure | **Still present** (elevated to High H4) |
| M3 | Anchor gap pro-rated linearly despite seasonality | **Still present** (M1 below) |
| M4 | Forecast cannot cross the year boundary | **Still present** (folded into H1) |
| L1 | Regime multiplier changes wet-day frequency, not intensity | **Still present** (M8) |
| L2 | Markov transition convention flagged provisional | **Still present** (L3) |
| R1 | Markov implies ~124 wet days vs anchor 101.8 | **Still present** (M2) |
| R2 | Forecast calibration scores regime-blind truth | **Still present** (M3) |
| R3 | Every year repeats the same base weather for a seed | **Still present** (L2) |
| R4 | Anchor baseline not readable; misleading gap names/units | **Still present** (L3) |
| R5 | Field `seasonPrecipMm` never reset across crop years | **Still present** (M4) |
| R6 | `get_climate` description/payload stale and narrow | **Payload resolved**, description still stale (H3) |
| R7 | Year-path exports dead while docs call them live | **Still present** (L1) |
| R8 | Day-365 forecast returns an empty OK | **Still present** (folded into H1) |
| R9 | Climate catalog probabilities sum to 0.90 | **Still present** (M7) |
| R10 | `seasonToDatePrecipMm` recomputes whole year | **Still present** (M6) |
| R11 | Two drought predicates in the agronomy pass | **Still present** (M5) |
| — | Profit lens is a generic soil proxy | **New / High** (H5) |

## Resolved since prior audit

These were fixed or narrowed relative to the baseline; they are not counted as
open findings:

- **Anchor helpers now have callers** (the prompt's "M-1"): `observe-views.ts#projectWeatherView`
  publishes `dailyAnchorGapMm` (2302–2305, now via
  `amesPrecipitationAnchorGapForSeason(today.precipMm, 1)`) and `seasonAnchorGapMm`
  (2306–2309), and the field block publishes `seasonAnchorGapMm` (3633–3639).
  The annual `amesPrecipitationAnchorGapMm()` remains test-only.
- **Regime multipliers now condition the wet draw** (prompt note):
  `calibrated-weather.ts#WET_REGIME_PROBABILITY_MULTIPLIER` is consumed by
  `wetProbability` (162–176) via `weather.ts#dailyWetStatesForSeed` (326–345) and
  `wetStateForDay` (356–367).
- **`get_climate` payload no longer drops regime fields** (baseline R6): the
  handler returns the `ClimateRegimeState` object verbatim
  (`advanced-systems.ts` 2902–2904), so `startedYearIndex`,
  `precipitationMultiplier`, `temperatureDeltaC` and `growingSeasonShiftDays`
  are present when set. Only the stale description remains (H3).
- **Calibration truth resolvers can now take a climate** (narrows baseline R2):
  `marketing-plan.ts#forecastCalibrationReport` (466–472) and
  `#forecastIntervalCoverageAllVariables` (628–634) accept an optional
  `climate` and resolve truth with `weatherForRunDay` (492–497, 651–652). The
  remaining defect is that the tool does not pass it (M3).
- **`weatherYearFor` now exists** (prompt note, `weather.ts` 1707–1726) and
  delegates to `weatherForRunDay`; it still has no production caller (L1).

## High

### H1. Public weather forecast is regime-blind and discards caller field/year context (still present)

- Evidence: `src/farmbench/tools/registry/observe.ts#get_weather_forecast` calls
  `forecastWeatherWithConfidence(seed, targetDay, horizonDays, state.clock.day)`
  (555–560) with **no** `ForecastFieldOptions`. `weather.ts#forecastWeather` then
  uses `dailyWeather(seed, targetDay)` with default `regime: 'normal'` (647–648),
  while settlement uses `weatherForStateRead` with the persisted regime
  (2125–2163; `agronomy.ts` 1267–1274). The observation's 3-day
  `forecastOutlook` passes `climate` and `yearIndex`
  (`observe-views.ts` 2350–2368 → `observe-alerts.ts#forecastBandDay` 2115–2131),
  so the two public forecasts disagree for the same day. The tool's fallback
  schema advertises `fieldId`/`field_id` and `yearIndex`/`year_index`
  (`tools/input-schema-fallbacks.json`) but the handler reads only `days` and
  `context.seed`. The catalog branch also uses phantom field id `'forecast'`
  (weather.ts 643). `availableDays = Math.min(days, 365 - state.clock.day)`
  (observe.ts 529) returns 0 on day 365 with `code: 'OK'`.
- Impact: in a drought or wet year the 7-day forecast describes a normal year —
  precisely the year a rainfall strategy is paid for reading — and the agent
  cannot ask for a field-local forecast despite the advertised argument.
- Fix: in `forecastWeather` replace the no-field fallback (weather.ts 648) with
  `weatherForRunDay({ seed, climate: field?.climate, yearIndex: field?.yearIndex ?? 0, day: targetDay })`;
  in `get_weather_forecast` pass
  `field: { climate: state.climate, yearIndex: state.clock.yearIndex }` and a real
  `fieldId` when supplied; drop the phantom `'forecast'` id; add `regime` to each
  row; wrap `targetDay` into the next `yearIndex` (or return
  `FORECAST_WINDOW_EXHAUSTED` on day 365) and include `yearIndex` in the row.

### H2. Generator normal total (805 mm) is 154 mm below the anchor it is compared against (still present)

- Evidence: `MONTHLY_NORMALS` (`weather.ts` 240–257) sums to 805;
  `calibrated-weather.ts#LIVE_NORMAL_ANNUAL_PRECIP_MM` (35–37) is that sum and
  `dailyWeather` scales Gamma amounts to it (442–451). `AMES_ANCHOR.annualPrecipitationMm`
  is 959 (19–32) and `amesPrecipitationAnchorGapForSeason` pro-rates 959
  (55–68); `amesPrecipitationAnchorGapMm()` returns +154 (40–42). Two
  `CALIBRATION_BANDS` entries disagree: `weather-annual-precipitation` 700–900 mm
  with basis “around 805 mm” (`validity/calibration.ts` 397–408) and
  `ames-annual-precipitation` 950–970 mm (1098–1108).
- Impact: a neutral season reads about −154×day/365, so a developing drought is
  indistinguishable from a structural bias; the published calibration bands
  contradict each other.
- Fix: normalize `MONTHLY_NORMALS` to `AMES_ANCHOR.annualPrecipitationMm` before
  use (preserve the monthly shape), or rename the readout to
  `liveNormalVsAnchorMm` and publish realized-vs-live-normal separately;
  reconcile both `CALIBRATION_BANDS` entries in the same change.

### H3. No season-scale regime/precipitation outlook tool; `get_climate` description stale (still present)

- Evidence: `get_climate` (`tools/registry/advanced-systems.ts#climateTool`,
  2881–2912) returns only `regime`, `history`, `definition`,
  `lastUpdateYearIndex` and `lastUpdateDay`; no expected remaining
  precipitation, realized-to-date total, regime/wet-day multiplier or
  month-normal curve. Its description still says it returns an empty regime in
  neutral year zero (2890), although `advanceClimateState` always creates a
  year-zero regime. `get_weather_forecast` remains capped at 7 days. The
  observation's realized-vs-anchor and one-day band (observe-views.ts 2302–2310,
  2373–2383) is the partial coverage.
- Impact: the agent can see the past gap and today's spell but cannot plan the
  rest of the season against the regime — the central promise of the lens.
- Fix: add a `seasonOutlook` block to `get_climate` with expected remaining mm
  from cumulative `MONTHLY_NORMALS`, realized-to-date from
  `observe-views.ts#seasonToDatePrecipMm`, the regime `precipitationMultiplier`
  and `WET_REGIME_PROBABILITY_MULTIPLIER`, labelled advisory; update the
  description.

### H4. Forecast rows and published bands omit wet/dry band and spell structure (still present)

- Evidence: `forecastWeather`'s return literal (`weather.ts` 670–687) has no
  `wetStreakDays`, `dryStreakDays`, `wetState` or `meteorologicalSeason`;
  `isWetDay`/`pWetTomorrow` are added only when `field.climateCatalog !== undefined`
  (684–686), which `get_weather_forecast` never supplies. `observe-alerts.ts#PublishedForecastBandDay`
  (2066–2079) and `#publishedForecastBand` (2095–2111) carry only the seven
  numeric bands, no band or streak.
- Impact: the agent sees amounts but not the wet/dry run ahead; spell-driven
  scheduling is impossible from the public forecast surface.
- Fix: publish `isWetDay`, `previousDayWet`, `wetStreakDays`, `dryStreakDays`,
  `pWetTomorrow` and `meteorologicalSeason` on each forecast row, derived from
  `wetStateForDay(seed, targetDay, regime)`, labelled advisory with
  `settlementInput: false`; extend `PublishedForecastBandDay` in
  `observe-alerts.ts` with the same fields.

### H5. Profit lens is a generic soil proxy; nothing attributes profit to rainfall (new)

- Evidence: `scoring.ts#environmentalQualityBreakdown` (569–627) computes
  `soilQualityCents` only from N/P/K sufficiency, compaction, deep compaction and
  stone (611–625) — no precipitation, soil-water or regime term.
  `tools/registry/profit-levers.ts#get_profit_levers` returns
  `fullOpportunityReport` plus a catalog-derived `advisoryBand` stamped
  `settlementAuthority: false` (57–70). Rainfall affects NAV only indirectly
  through `yield.ts#etDeficitYieldFactor` and harvested lots; no tool reports
  realized-regime profit.
- Impact: the agent cannot tell whether a wet/dry strategy paid, so the forecast
  can look cosmetic even though water is live in settlement.
- Fix: add a `waterRegimeProfit` block to `get_nav_breakdown`/`get_profit_levers`
  reporting realized precipitation vs the corrected anchor, the applied
  `etDeficitYieldFactor` range and the harvested-lot revenue delta from
  `harvest-summary.ts`, explicitly advisory; close H1–H4 first and have the
  operator run a fixed-seed counterfactual before claiming profitability.

## Medium

### M1. Anchor gap is pro-rated linearly despite strong seasonality (still present)

- Evidence: `amesPrecipitationAnchorGapForSeason` computes
  `realized − 959 × day/365` (`calibrated-weather.ts` 65–67); `MONTHLY_NORMALS`
  ranges 25 mm (Jan) to 115 mm (Jun).
- Fix: compare against cumulative monthly normals through `dayOfYear`.

### M2. Markov chain implies ~124 wet days/year against the anchor's 101.8 (still present)

- Evidence: `wetDayStationaryProbability` (calibrated-weather.ts 183–192) gives
  MAM 0.393, JJA 0.347, SON 0.322, DJF 0.292 → ~123.7 wet days vs
  `AMES_ANCHOR.wetDaysPerYear = 101.8` (+21.5%). `AMES_ANCHOR.wetDayThresholdMm`
  (0.25) has no consumer outside tests, so `isWetDay` can be true below the
  anchor threshold. Amounts are rescaled to normals, making events lighter.
- Fix: retune `WET_DRY_MARKOV` to the anchor wet-day fraction (or register a
  waiver) and gate `isWetDay` and the amount on `wetDayThresholdMm`.

### M3. Forecast calibration scores regime-blind truth (still present)

- Evidence: `tools/registry/info-economy.ts#submit_forecast` and `#get_forecast_calibration`
  call `forecastCalibrationReport` (1315–1320) and
  `forecastIntervalCoverageAllVariables` (1343–1348, 1376–1390) without
  `state.climate`, although both accept a `climate` argument
  (`marketing-plan.ts` 466–472, 628–634) and resolve truth via `weatherForRunDay`.
- Fix: pass `state.climate` and `context?.catalog?.climate` into both calls.

### M4. Field `seasonPrecipMm` never resets across crop years (still present)

- Evidence: `weather.ts#nextFieldRainAccumulator` (151–169) only adds;
  `state/field-state.ts` line 266 carries no year stamp; no rollover resets it.
- Fix: stamp `seasonYearIndex` and reset the accumulator when the clock year
  differs.

### M5. Two drought predicates in the agronomy pass (still present)

- Evidence: `agronomy.ts` passes event-only `drought` (1275–1279) to
  `settleFieldWeatherAndSoil` (1360), while ET potential uses
  `droughtForEt = droughtActiveForState(...)` (1280, used 1952).
- Fix: pass one shared predicate (or both explicitly named) to
  `settleFieldWeatherAndSoil`.

### M6. `seasonToDatePrecipMm` recomputes the whole year per observation build, with a one-day basis mismatch (still present)

- Evidence: `observe-views.ts#seasonToDatePrecipMm` (2234–2246) loops day
  1..`clock.day` calling `weatherForStateRead` each time (no daily-weather memo;
  only `WET_STATE_CACHE` is memoised) and includes today, while the field
  accumulator holds completed nights only.
- Fix: memoize per-`(seed, year, day)` resolved weather or persist a season
  total; use the same cut-off for both `seasonAnchorGapMm` fields.

### M7. Climate catalog probabilities sum to 0.90 and silently fall through to neutral (still present)

- Evidence: `catalog/data/climate/regimes.json` sums to
  0.50+0.12+0.10+0.08+0.06+0.04 = 0.90; `weather.ts#climateRegimeForYear`
  (1034–1072) returns `'neutral'` after the loop (1072) for the remaining 10%.
  With `variable` disabled by default (`run-config.ts#variableRegimeEnabledFor`)
  another 0.04 becomes neutral.
- Fix: normalize the catalog probabilities or register the residual explicitly,
  and validate the sum at parse time.

### M8. Regime multiplier changes wet-day frequency, not intensity; fallback intensity table diverges (still present)

- Evidence: `WET_REGIME_PROBABILITY_MULTIPLIER` is read only by `wetProbability`
  (calibrated-weather.ts 162–176); amounts are Gamma-scaled to monthly normals.
  Intensity shifts come from the catalog `precipitationMultiplier` via
  `applyClimateRegimeState` (`weather.ts` 1954–1994), while the pre-persisted
  fallback `applyClimateRegime` uses a different table (0.35/1.45 at 1403/1411
  vs catalog 0.7/1.35).
- Fix: publish a frequency-vs-intensity explanation in `get_climate` with the
  combined multiplier, and delete or align the fallback table.

## Low

### L1. Whiplash-suppression / year-path exports have no production caller while docs call them live (still present)

- Evidence: `coherentRegimeSequence` (calibrated-weather.ts 113–129) is reachable
  only via `weather.ts#climateRegimeSequence` (1098–1121);
  `climateRegimeSequence`, `weatherYear` (1698–1704) and `weatherYearFor`
  (1707–1726) have no caller under `src/farmbench` outside their own definitions
  (grep). `advanceClimateState` uses `isWhiplashSequence` directly (1294), so
  behavior is correct. `lat.md/precision-agronomy.md` line 93 says
  `weatherYearFor` and the climate-regime sequence are live; the prompt lists
  `weatherYearFor` as a new symbol.
- Fix: wire them into the season/annual read path or delete them and correct the
  doc claim.

### L2. Every crop year repeats the same base weather for a seed (still present)

- Evidence: `dailyWeather` draws use `(seed, day)` only (weather.ts 433–435, 462,
  478–482); the wet chain is keyed `${seed}:${regime}` (320). Two years in the
  same regime are bit-identical. Nil within the single scored year.
- Fix: fold `yearIndex` into the RNG coordinate and the `WET_STATE_CACHE` key.

### L3. Markov convention comment still provisional; anchor/helper labels misleading (still present)

- Evidence: the comment above `WET_DRY_MARKOV` (calibrated-weather.ts 133–139)
  still calls the pair reading unconfirmed, though `CALIBRATION_BANDS` pins
  `mam-wet-after-wet` 0.25–0.27 (validity/calibration.ts 1110–1120). No tool
  publishes `AMES_ANCHOR`; `amesPrecipitationAnchorGapMm()` has no production
  caller; `amesSolarAnchorGapMm` (calibrated-weather.ts 44–50) returns an MJ/m²/day
  delta under an “Mm” name; `dailyAnchorGapMm` is a one-day deviation, not a
  cumulative gap.
- Fix: confirm the convention against the source and rewrite the comment;
  publish anchor constants and the pro-rate basis; rename the solar helper and
  label the daily gap as a one-day deviation.

## Checked and working (source-verified)

- `dailyWeather` emits the calibrated Markov + Gamma rain and
  `validateDailyWeather` bounds it; the `amountScale` clamp and 150 mm cap hold.
- `WET_REGIME_PROBABILITY_MULTIPLIER` conditions the wet chain
  (`dailyWetStatesForSeed`, `wetStateForDay`).
- `advanceClimateState` suppresses whiplash on the persisted history.
- `weatherForRunDay` / `weatherForStateRead` thread the persisted regime through
  the read path and settlement (`agronomy.ts` 1267–1274).
- Confidence forecasting is reachable in `weather.ts#forecastWeatherWithConfidence`;
  forecast bands are labelled `advisory-forecast` with `settlementInput: false`.
- Observation publishes realized-vs-anchor gaps and a wet/dry band; field
  status publishes rain accumulators and a next-day band beside the spray verdict.
- A `weather_premium` subscription with a registered `subscribe` tool unlocks
  detailed bands.
- Rain reaches soil water, tile drainage, ponding, trafficability, ET-deficit
  yield factors and harvest settlement through live engine paths; NAV keeps both
  holding and forced-liquidation bases.
