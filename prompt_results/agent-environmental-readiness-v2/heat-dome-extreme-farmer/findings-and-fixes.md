# Findings and fixes

Re-derived on 2026-12-28 from the current tree for
`prompts/environmental-prompts/13-heat-dome-extreme-farmer.md`.
Evidence classes: `source-verified` + `runtime-probed` (see
[verification.md](verification.md)). Severity is impact on an AI agent trying to
run a heat-dome-aware 365-day season.

## What already works

- The heat dome is catalogued (0.1667/yr, 24 ticks, high severity) with a
  calibrated `CALIBRATED_EXTREMES` record and `EVENT_MAGNITUDES` band.
- The 1-in-6 arm roll is real (176/1000 seeds armed).
- The 5-day ≥32 °C trigger exists, and on a firing seed the dome is created with
  `tMaxUpliftC = 9` and `impactBandMidpoint = 0.075`.
- `agronomy.ts` applies the uplift to settlement weather and the impact band to
  `floweringHeatFactor` and `thermalQuality`, which reach harvested yield.
- `get_extreme_outlook` (no args) publishes the live trigger band, streak and
  annual probability; `arm_disaster_campaign` can stage a dome publicly.

## Findings (highest severity first)

### F-01 [High] Effective dome firing rate is ~0.5 % (1-in-200), not 1-in-6

- **Symptom.** The dome can only fire when an armed year also contains a
  5-consecutive-day ≥32 °C streak. Over 1,000 seeds: 176 armed (17.6 %),
  24 with a ≥5-day streak (2.4 %), **5 both (0.5 %)**. `--seed 1` is not armed;
  the firing seeds are 151 (day 136), 468 (139), 646 (148), 863 (143), 906 (144).
- **Why.** `createEventSystem` ANDs `heatDomeArmedForYear(...)` with the
  independent weather-derived `hotDayStreak(...)`. The arm draw never feeds the
  weather generator. `shockFrequencyMultiplier` does not apply to the dome.
- **Fix.** Make an armed year actually produce the spell instead of hoping for
  it. In `src/farmbench/engine/weather.ts#resolveWeatherForDay` (after
  `applyClimateRegime`), when `heatDomeArmedForYear(seed, yearIndex, pack)` is
  true and the day is inside a deterministic July spell window derived from the
  year's warmest 5-day window (`uniform(seed,'events',yearIndex,'heat-dome-spell-day')`),
  add the calibrated uplift (e.g. +4 °C) so `hotDayStreak` clears
  `HEAT_DOME_REQUIRED_HOT_DAYS` on the spell's 5th day. Keep the event's
  `tMaxUpliftC` as the extra event-time heat. Add a regression test that loops
  seeds and asserts every armed seed fires exactly one dome. Do **not** simply
  change `extremeAnnualProbability` — the arm roll is already correct.
- **Files/symbols.** `src/farmbench/engine/weather.ts#resolveWeatherForDay`,
  `src/farmbench/engine/events.ts#createEventSystem`, `#hotDayStreak`,
  `#heatDomeArmedForYear`, `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES`.

### F-02 [High] `get_extreme_outlook` cannot accept `includeDeclaredTrigger` or `eventId`

- **Symptom.** Dispatched calls with `{includeDeclaredTrigger:true}` or
  `{eventId:'heat_dome'}` return `VALIDATION_ERROR: must NOT have additional
  properties`. The provider schema exposes only generic read filters
  (`days/fromDay/limit/mode/toDay/yearIndex/zone_id`). So `declaredTrigger`,
  `triggerBasis`, `aspirational`, `liveBand` are unreachable and the agent
  cannot see the declared ("above 35 °C × 5 July days") vs live (32 °C × 5)
  band distinction.
- **Why.** `src/farmbench/tools/input-schema-fallbacks.json` records
  `"get_extreme_outlook": ["action","fieldId","field_id"]`; the registry builds
  the provider schema from this list and dispatch validation is closed.
- **Fix.** Add `eventId` and `includeDeclaredTrigger` to
  `TOOL_ARG_KEYS_BY_NAME["get_extreme_outlook"]` in
  `src/farmbench/tools/input-schema-fallbacks.ts` (and regenerate the JSON table
  if it is generated), then add both keys to the read-arg allowlist in
  `src/farmbench/tools/registry.ts#READ_ARG_ALLOWLIST` (or mark the schema
  hand-written) so `validateToolArgs` accepts them. Add a schema-parity test.
- **Files/symbols.** `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`,
  `src/farmbench/tools/registry.ts#READ_ARG_ALLOWLIST`,
  `src/farmbench/tools/registry/events.ts#eventsToolEntries`.

### F-03 [High] `tests/unit/engine/events-chains-e.test.ts` dome test is red

- **Symptom.** `bun test tests/unit/engine/events-chains-e.test.ts -t "seeded hot night"`
  fails deterministically: the test picks seed `3` and its first ≥32 °C day,
  which is a 1-day streak, and the 5-day threshold refuses to fire.
  `enh-heat-thresholds.test.ts` also times out in its soybean case (it scans up
  to 100 seeds × 365 days of weather per lookup).
- **Fix.** Update the test to search for an armed seed with a qualifying
  multi-day spell (as `enh-heat-thresholds.test.ts` already does), prefer seed
  151; or use a deterministic fixture clock/streak. Cache per-seed weather in
  the enh test or use `hotDayStreak` on a precomputed array to remove the 5 s
  timeout.
- **Files.** `tests/unit/engine/events-chains-e.test.ts`,
  `tests/unit/engine/enh-heat-thresholds.test.ts`.

### F-04 [High] One physical dome creates duplicate events and self-compounding

- **Symptom.** Replaying `createEventSystem` on seed 151 shows a new `heat_dome`
  created on days 136, 137 and 138 (streak 5, 6, 7): 3 overlapping events, 3
  notices, and `compoundFactor` 1 → 1.25 → 1.5 for one spell. `activeHazardCount`
  reports 2–3.
- **Fix.** Guard the dome branch in `createEventSystem`: skip when an active or
  same-year dome record already exists, e.g.
  `state.events.some(e => e.eventId === 'heat_dome' && e.yearIndex === clock.yearIndex)`.
  Alternatively track `climate.lastHeatDomeYearIndex`. Add a replay test asserting
  exactly one dome record for a 7-day streak.
- **Files/symbols.** `src/farmbench/engine/events.ts#createEventSystem`.

### F-05 [Medium] `compoundLossFactor` uses first active event, not the max

- **Symptom.** With dome (`compoundFactor: 1`) and a later hail
  (`compoundFactor: 1.5`) both active, `compoundLossFactor` returns **1**, so
  compounding never reaches crop stress in the normal ordering (dome first).
- **Fix.** Replace the `.find(...)` with a max reduction over all active events
  that carry a `compoundFactor` (default 1), clamped to 2.
- **Files/symbols.** `src/farmbench/engine/events.ts#compoundLossFactor`.

### F-06 [Medium] Dome heat is invisible to observation, forecast, livestock and apiary

- **Symptom.** `agronomy.ts` passes `{events: state.events, tick}` to
  `weatherForRunDay`, but `observe-views.ts#projectWeatherView` /
  `buildObservationContext`, `tools/registry/observe.ts#get_weather_forecast`,
  `forecastWeather*`, `engine/livestock.ts` and `engine/bees.ts` do not.
  Dispatched probe: observation `weather.tMaxC` was `10.5` while settlement saw
  `19.5` during an active dome. `apiary-quality.ts` passes `events` but not
  `tick`, which still yields uplift 0.
- **Fix.** Add a single state-aware resolver
  (e.g. `weatherForState(state, clock)` in `engine/weather.ts`) that always
  supplies `events` and `tick`, and route observation, forecast, livestock and
  apiary weather reads through it. Add a test pinning observation `tMaxC` equals
  settlement `tMaxC` while a dome is active.
- **Files/symbols.** `src/farmbench/engine/weather.ts#weatherForStateRead`,
  `src/farmbench/engine/observe-views.ts#projectWeatherView`,
  `src/farmbench/engine/observe-views.ts#buildObservationContext`,
  `src/farmbench/tools/registry/observe.ts#get_weather_forecast`,
  `src/farmbench/engine/livestock.ts`, `src/farmbench/engine/bees.ts`,
  `src/farmbench/engine/apiary-quality.ts`.

### F-07 [Medium] No insurance or disaster-aid eligibility for `heat_dome`

- **Symptom.** `FORAGE_DISASTER_EVENTS` has `heat_wave` but not `heat_dome`;
  `PREVENTED_PLANTING_EVENT_IDS` has `heat_wave` but not `heat_dome`. A dome-
  caused loss cannot claim disaster aid, prevented planting, or a crop-insurance
  loss.
- **Fix.** Add `'heat_dome'` to both event sets (or make the cascade dome share
  the `heat_wave` eligibility list) and cover it in the insurance/disaster aid
  tests. Verify `claim_disaster_aid` accepts an active `heat_dome` record.
- **Files/symbols.** `src/farmbench/engine/disaster-aid.ts#FORAGE_DISASTER_EVENTS`,
  `src/farmbench/engine/insurance-engine.ts#PREVENTED_PLANTING_EVENT_IDS`,
  `#insuranceForceMajeurePolicy`.

### F-08 [Medium] Magnitude band is display-only; dome effect is a fixed midpoint

- **Symptom.** `EVENT_MAGNITUDES.heat_dome` (0.7–1.3) and the event severity
  never modulate the dome's crop effect: every dome gets
  `impactBandMidpoint = 0.075`. The calibrated
  `livestockHeatMortality: [0.015,0.015]` band is never applied.
- **Fix.** In `armCatalogEvent` / `createEventSystem`, derive
  `impactBandMidpoint` from `eventMagnitude('heat_dome', severity)` (clamped to
  the published `cornPollinationLossPerDay` band) or draw within the band. Add
  the `livestockHeatMortality` channel to the livestock heat path once F-06
  threads the uplift.
- **Files/symbols.** `src/farmbench/engine/events.ts#armCatalogEvent`,
  `#createEventSystem`, `src/farmbench/engine/events-breadth.ts#EVENT_MAGNITUDES`,
  `src/farmbench/engine/calibrated-weather.ts#extremeSeverityMidpoint`.

### F-09 [Medium] `heat_dome_response` scenario is a no-op for the dome

- **Symptom.** The lifecycle driver and both scenario-library entries describe
  "elevated shock frequency so heat-dome arming and heat stress reach
  settlement", but only set `shockFrequencyMultiplier: 2`, which the dome path
  ignores.
- **Fix.** Either arm the dome explicitly in `environmentalEventDriverState`
  for `heat_dome_response` (use `armCatalogEvent` on a fixed summer day, as
  `compound_disaster_year` does), or make the dome honour
  `shockFrequencyMultiplier` (e.g. divide the return interval). Update the note
  if neither is desired.
- **Files/symbols.** `src/farmbench/runner/lifecycle-drivers.ts#environmentalEventDriverState`,
  `src/farmbench/runner/scenario-library.ts` (`heat-dome-response-year`,
  `heat-dome-year`).

### F-10 [Low] `get_climate` omits the extreme pack; pack defaults disagree

- **Symptom.** `get_climate` returns `{regime, history, definition, lastUpdateYearIndex, lastUpdateDay}`
  with no `enabledExtremePack`; `observe-views.ts` defaults
  `state.climate?.enabledExtremePack ?? []` while `get_extreme_outlook` defaults
  to `DEFAULT_ENABLED_EXTREME_PACK`. Before the first climate tick
  `get_climate.regime` is `null`.
- **Fix.** Add `enabledExtremePack` to the `get_climate` payload and use
  `DEFAULT_ENABLED_EXTREME_PACK` consistently in the observation view.
- **Files/symbols.** `src/farmbench/tools/registry/advanced-systems.ts`
  (`climateTool`), `src/farmbench/engine/observe-views.ts#projectWeatherView`.

### F-11 [Low] "heat-dome-extreme-farmer" profit lens is a synthetic proxy

- **Symptom.** The only lens with this id is
  `cropLens('heat-dome-extreme-farmer', 'growing crops yield', 160, 40, ['shaded','heat-dome'])`,
  which hard-codes 160 vs 40 bu/ac and never creates a `heat_dome` event.
- **Fix.** Replace the proxy with a paired run that arms the event on the
  careful arm's avoided window vs the control arm's exposed window, or relabel
  the lens and publish a separate dome-event counterfactual.
- **Files/symbols.** `src/farmbench/runner/lifecycle-drivers-environmental.ts`
  (`cropLens('heat-dome-extreme-farmer', ...)`).

### F-12 [Low] Documentation drift

- `lat.md/weather.md` states `HEAT_DOME_REQUIRED_HOT_DAYS (1 day)`; the code and
  tool publish 5. Update the doc. Also note that the uplift injection lives in
  `resolveWeatherForDay`, not `applyClimateRegime`, even though the prompt
  points at `applyClimateRegime`.
- `lat.md/weather.md` already flags the declared 35 °C × 5-day trigger as
  unreachable; keep that wording aligned with `aspirational: true`.
- **Files.** `lat.md/weather.md`, `lat.md/events-markets.md`.

### F-13 [Low] `HEAT_DOME_LIVE_MONTHS` is opt-in

- **Symptom.** The July-only live band is enforced only when
  `liveHazardTriggersEnabled` is set; by default a dome could fire in any month.
  (Current firing seeds all land in July, so latent.)
- **Fix.** Apply `HEAT_DOME_LIVE_MONTHS` unconditionally for the heat dome (the
  weather that triggers it is already July-seasonal) or document the opt-in.
- **Files/symbols.** `src/farmbench/engine/events.ts#createEventSystem`,
  `#HEAT_DOME_LIVE_MONTHS`.

## Suggested order of work

1. F-01 (firing probability) → makes the whole tree reachable.
2. F-04 (duplicate events) → stops one dome counting as three.
3. F-02 (outlook schema) + F-03 (red test) → restores the agent surface and CI.
4. F-06 + F-05 + F-07 → observation/settlement/compounding parity.
5. F-08/F-09/F-10/F-11/F-12/F-13 → calibration and documentation hygiene.

## Implementation status

All findings were implemented at the root cause on 2026-12-30. Targeted evidence
is `tests/unit/engine/heat-dome-fixes.test.ts` (11 pass, 0 fail), plus the
existing event/heat tests named below. A 1,000-seed sweep after F-01 gives
`armed 176, reached 176` (17.6 %, matching the 1-in-6 arm roll).

| ID | Severity | Status | Files / symbols | Targeted test evidence |
|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/engine/weather.ts#heatDomeSpellWindow`, `#heatDomeSpellUpliftC`, `#resolveWeatherForDay`; `events.ts#HEAT_DOME_REQUIRED_HOT_DAYS` restored to 5 | `heat-dome-fixes.test.ts` "every armed year produces a seeded 5-day July spell"; 1,000-seed sweep 176 armed → 176 reached |
| F-02 | High | Implemented and verified | `registry/events.ts` explicit schema (`eventId`, `includeDeclaredTrigger`, `include_declared_trigger`); `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`; `registry.ts#READ_ARG_ALLOWLIST` | `heat-dome-fixes.test.ts` "get_extreme_outlook accepts declared-trigger arguments"; `drought-heat-bloom-fixes.test.ts` "get_extreme_outlook accepts its declared arguments" |
| F-03 | High | Implemented and verified | `tests/unit/engine/events-chains-e.test.ts` searches for a qualifying streak; `tests/unit/engine/enh-heat-thresholds.test.ts` caches the hot-day lookup and gives the agronomy tick a 20 s timeout | `events-chains-e.test.ts -t "seeded hot night"` 1 pass; `enh-heat-thresholds.test.ts` 6 pass |
| F-04 | High | Implemented and verified | `events.ts#createEventSystem` skips a second heat dome in the same year (campaign `-armed-` placeholders excluded) | `heat-dome-fixes.test.ts` "one streak fires one dome record, not one per hot night" |
| F-05 | Medium | Implemented and verified | `events.ts#compoundLossFactor` max reduction over active events, clamped to 2 | `heat-dome-fixes.test.ts` "compoundLossFactor takes the maximum active factor" |
| F-06 | Medium | Implemented and verified | `weather.ts#ForecastFieldOptions`, `#weatherForField`, `#forecastWeather` accept `events`/`tick`; `observe-views.ts`, `registry/observe.ts#get_weather_forecast`, `livestock.ts`, `livestock-tick.ts`, `bees.ts` pass `events`+`tick` | `heat-dome-fixes.test.ts` "observation and settlement see the same dome tMaxC" |
| F-07 | Medium | Implemented and verified | `disaster-aid.ts#FORAGE_DISASTER_EVENTS`; `insurance-engine.ts#PREVENTED_PLANTING_EVENT_IDS`; `insuranceForceMajeureEventIds` union | `heat-dome-fixes.test.ts` "heat_dome is accepted as a force-majeure and forage disaster event" |
| F-08 | Medium | Implemented and verified | `events.ts#heatDomeImpactBandMidpoint` (magnitude-scaled, clamped to `cornPollinationLossPerDay`), used by `armCatalogEvent`, `createEventSystem` and the campaign path; `livestock.ts`/`livestock-tick.ts#heatDomeMortality` applies the calibrated `livestockHeatMortality` band | `heat-dome-fixes.test.ts` "impact band scales with the dome magnitude band" |
| F-09 | Medium | Implemented and verified | `runner/lifecycle-drivers.ts#environmentalEventDriverState` arms a calibrated July `heat_dome` via `armCatalogEvent`; `scenario-library.ts` notes updated | `heat-dome-fixes.test.ts` "the heat_dome_response driver arms the dome event" |
| F-10 | Low | Implemented and verified | `registry/advanced-systems.ts#climateTool` publishes `enabledExtremePack`; `observe-views.ts` defaults to `DEFAULT_ENABLED_EXTREME_PACK` | `heat-dome-fixes.test.ts` "get_climate publishes the enabled extreme pack" |
| F-11 | Low | Implemented and verified | `lifecycle-drivers-environmental.ts#heatDomeLens` replaces the 160-vs-40 proxy with an armed `heat_dome` control arm and calibrated flowering-heat yield | `heat-dome-fixes.test.ts` "heat-dome-extreme-farmer lens prices a real armed dome" |
| F-12 | Low | Implemented and verified | `lat.md/weather.md`, `lat.md/events-markets.md`, `calibrated-weather.ts` `liveTrigger.note` updated to 5-day July spell and unconditional month gate | documentation diff reviewed |
| F-13 | Low | Implemented and verified | `events.ts#createEventSystem` applies `HEAT_DOME_LIVE_MONTHS` unconditionally for weather-triggered domes | `events-chains-e.test.ts` seeded dome test; `heat-dome-fixes.test.ts` |
