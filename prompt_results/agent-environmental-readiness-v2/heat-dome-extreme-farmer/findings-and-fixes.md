# Findings and fixes - heat dome

Severity-ranked, source-verified unless labelled otherwise. **No runtime probe,
test run or 365-day simulation was executed in this re-audit.** Evidence labels
follow the prior convention: *source-verified*, *committed-artifact*,
*runtime-probed*, *historical*.

## Disposition of the previous audit

| Previous | Disposition |
|---|---|
| H1 dawn dome cannot fire from weather | **Partially resolved** - warm tail added; seed-level firing unproven (carried as HD-1) |
| M1 impact band never reaches crop stress | **Resolved** - band multiplies flowering heat in both stand paths |
| M2 `lat.md/weather.md` publishes 1 day | **Still present** (HD-7) |
| L1 two probability authorities | **Still present** (HD-18) |
| L2 compounding uses one stale stamp | **Still present** (HD-19) |
| L3 July-only band is opt-in | **Still present** (HD-20) |

## Resolved since previous audit

- **M1 resolved.** `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`
  (lines 172-187) now multiplies `floweringHeatFactor` by `(1 - domeLossPerDay)`
  when a dome is active, the stand is flowering, tMax exceeds the crop heat
  threshold and the crop's own hot-day minimum is met. The whole-field path
  (`agronomy.ts:1620-1627`, `1913`) and the zone path (`crop-zones.ts:720-758`,
  `agronomy.ts:2117-2168`) both supply the band. `thermalQuality` flows into
  `dailyGrowthSufficiency` (`phenology.ts:1013-1024`), so the band reaches
  `biologicalYieldPerAcre`, not only telemetry.
- **H1 partially resolved.** A seeded summer heat spike of +5 to +9 C at 5%
  (`weather.ts#HEAT_SPIKE_PROBABILITY`, `#heatSpikeUpliftC`, lines 263-267,
  1374-1385, applied at 1435-1437 and 1974-1976) plus the climate-regime
  temperature offset remove the old structural ceiling. The `>=` gate and the
  decoupling of crop heat-kill via `floweringHeatMinimumHotDays()` are also in
  place. The seed-specific half is not re-verified; see HD-1.

## Open findings

### High

#### HD-1. Realized dome frequency is below the published 1-in-6, and firing on a fixed seed is unproven

- Evidence: `src/farmbench/engine/events.ts#createEventSystem` (lines 791-796)
  requires both `heatDomeArmedForYear(...)` (draw against 1/6,
  `calibrated-weather.ts#extremeAnnualProbability`) and
  `hotDayStreak(...) >= HEAT_DOME_REQUIRED_HOT_DAYS` (5) at >= 32 C
  (`events.ts:626-645`). July's neutral normal is 30 C tMax
  (`weather.ts#MONTHLY_NORMALS`, lines 240-257), the persisted heat regime adds
  2.5 C (`catalog/data/climate/regimes.json`), and the heat spike is a 5% daily
  draw. Therefore `P(dome) = 1/6 x P(streak | armed) < 1/6`. The docs publish
  1-in-6 (`lat.md/weather.md:74`, `lat.md/events-markets.md:35`,
  `lat.md/environmental-systems.md:71`). The prompt's note that the dome does
  not fire on the audit seeds is *historical* and could not be re-probed.
- Impact: the persona's whole edge is the extreme; if it almost never occurs on
  a seeded 365-day run, planning around it is moot and the published return
  interval is misleading.
- Fix: make one probability authority. In `events.ts`, extract
  `heatDomeTriggeredForDay(seed, climate, yearIndex, day)` and either drop the
  independent arm draw (trigger on streak + month, publishing the emergent
  rate) or calibrate the arm draw as
  `targetAnnualProbability / P(streak | climate)`; in
  `calibrated-weather.ts#extremeAnnualProbability` derive the dome value from
  the measured joint frequency; add a band test that sweeps a seed set and
  asserts realized dome frequency within tolerance of the published value.
  Update the three `lat.md` claims with the realized rate.

### Medium

#### HD-2. No already-active guard: one hot spell creates several overlapping domes

- Evidence: the trigger loop (`events.ts:774-872`) appends a new
  `heat_dome` event on every Night tick the streak holds; ids include the day
  (833-834), each dome lasts `max(20, 24)` ticks (841-848), and there is no
  `isEventActive` or id check. `activeHazardCount` counts each record
  (1397-1426), `compoundEventFactor` is stamped higher for each later dome
  (917-923), and a notice is emitted per event (1063-1075). Temperature uplift
  is not doubled because `weather.ts#activeHeatDomeUpliftC` takes the max
  (2014-2027), but compounding and observation are inflated.
- Impact: a long streak can max the compound loss factor to 2x from duplicate
  domes and report a false hazard count.
- Fix: in `createEventSystem`, skip the dome when
  `isEventActive(state.events, 'heat_dome', clock.ticks)` or a dome is already
  in `triggered`; key non-campaign records by `eventId` family in
  `activeHazardCount` so duplicates cannot multiply the count; add a band test
  with an armed long streak asserting exactly one active dome.

#### HD-3. Active-dome heat is invisible to observation, forecast and field-status weather

- Evidence: `weather.ts#resolveWeatherForDay` applies
  `activeHeatDomeUpliftC` only when `events` and `tick` are supplied
  (weather.ts:2098-2121). Only agronomy supplies them
  (`agronomy.ts:1267-1274`). `buildObservationContext`
  (`observe-views.ts:4501-4506`), `weatherForRead`
  (`tools/registry/observability.ts:2313-2323`) and `forecastWeather`
  (`weather.ts:604-656`, which reads `dailyWeather` when no field is given) do
  not. `get_extreme_outlook` publishes only today's streak
  (`tools/registry/events.ts:150-155`).
- Impact: the agent sees and forecasts pre-dome temperatures while the crop
  experiences +5 to +9 C; there is no multi-day streak outlook to plan around,
  only the current day.
- Fix: pass `events: state.events, tick: clock.ticks` into the observation and
  field-status reads (or publish `domeUpliftC` / `effectiveTMaxC` beside
  `tMaxC`), make forecasts event-aware, and add a forward `forecastHotDayStreak`
  (seeded weather, same `hotDayStreak` implementation) to `get_extreme_outlook`.

#### HD-4. `heat_dome` is excluded from disaster-aid and prevented-planting event sets

- Evidence: `disaster-aid.ts#FORAGE_DISASTER_EVENTS` (lines 13-20) and
  `insurance-engine.ts#PREVENTED_PLANTING_EVENT_IDS` (lines 97-110) list
  `heat_wave` but not `heat_dome`; `eventCoversLossDay` rejects any id not in
  the forage list (`disaster-aid.ts:153-157`). The catalog event id is
  `heat_dome` (`catalog/data/events/events.json`).
- Impact: a real calibrated dome cannot support a feed/grazing aid claim or a
  prevented-planting claim, while its uncalibrated sibling can. The prompt's
  settlement stage asks about disaster assistance for the extreme.
- Fix: add `'heat_dome'` to both lists (or normalize `heat_dome` to
  `heat_wave` in `eventCoversLossDay`) and add a test that a live dome event
  qualifies.

#### HD-5. `get_extreme_outlook`'s `includeDeclaredTrigger` is not on the tool schema or description

- Evidence: the handler reads it (`tools/registry/events.ts:112`), but
  `TOOL_ARG_KEYS_BY_NAME` / `COMMON_TOOL_ARG_KEYS`
  (`tools/input-schema-fallbacks.ts`, `fallbackArgKeysFor` 1401-1420) never
  declare it, and the description (registry/events.ts:107-108) does not name
  it. The provider-facing schema is built from those keys
  (`tools/registry.ts#fallbackInputSchema`, 435-465).
- Impact: `declaredTrigger`, `triggerBasis`, `aspirational` and `liveBand` are
  reachable only by guessing an undeclared argument; the declared-vs-live
  distinction is effectively hidden from a native tool caller.
- Fix: add `get_extreme_outlook: ['eventId', 'includeDeclaredTrigger']` to
  `TOOL_ARG_KEYS_BY_NAME`, name the flag in the description, or return the
  declared basis by default.

#### HD-6. The livestock heat-mortality band never settles

- Evidence: `livestockHeatMortality: [0.015, 0.015]` is declared in
  `calibrated-weather.ts#CALIBRATED_EXTREMES` (line 359) and has no reader
  anywhere under `src/`.
- Impact: the dome's animal-side impact band is cosmetic; a livestock-holding
  persona only sees general heat-window alerts.
- Fix: consume it in the livestock Night heat path (mortality or production
  factor above a heat threshold) or delete the band and mark it unimplemented;
  either way add a band test.

#### HD-7. `lat.md/weather.md` publishes the wrong hot-day requirement

- Evidence: `lat.md/weather.md` line 13 says
  `HEAT_DOME_REQUIRED_HOT_DAYS (1 day)` and line 15 says
  `32 °C × 1-day streak`; `events.ts:534` sets it to 5.
- Impact: a reader or agent-built plan assumes the dome needs one hot day.
- Fix: change both to 5 days and note the 32 C threshold and the July-only live
  band.

### Low

#### HD-8. `get_extreme_outlook` reports band/uplift from a non-active matching event

- Evidence: `matchingEvent = state.events.find(e => e.eventId === eventId)`
  (`tools/registry/events.ts:123-130`) has no active-window check, then its
  `impactBandMidpoint`/`tMaxUpliftC` are published (160-167) next to
  `triggered: false`.
- Fix: filter by `startTick <= clock.ticks < expiresAtTick`, or rename the
  fields to `lastEventImpactBandMidpoint`/`lastEventTMaxUpliftC`.

#### HD-9. `get_extreme_outlook` throws on an unknown `eventId`

- Evidence: `extremeAnnualProbability` and `extremeTriggerBasis` throw
  `RangeError` for unknown ids (`calibrated-weather.ts:416-420`, `440-444`);
  the handler calls them with caller input (`registry/events.ts:111-137`), and
  `eventId` is a common tool arg. An unexpected throw classifies as
  `HARNESS_ERROR` (`tools/tool-codes.ts#classifyToolError`).
- Fix: validate against `CALIBRATED_EXTREMES` and return
  `{code: 'UNKNOWN_ID', data: {eventId, knownEventIds}}` like
  `arm_disaster_campaign` does.

#### HD-10. `pollinationLossPerDayPct` is a fraction, not a percent

- Evidence: `pollinationLossPerDayPct: extremeSeverityMidpoint(...)` = 0.075
  (`registry/events.ts:156-159`), while `spikeProbabilityBand.probabilityPct`
  is a true percent (5) (`observe-views.ts:2337`).
- Fix: multiply by 100, or rename to `pollinationLossPerDay`.

#### HD-11. `heatDomeTriggerBand()` is test-only and publishes a min below the real threshold

- Evidence: no production caller (grep finds only tests); it returns
  `minC: 30` (`events.ts:546-558`) while `heatDomeHotDayThresholdC()` is
  `max(30, 32)` = 32 (538-540). `lat.md/weather.md:13` still cites it as the
  publisher.
- Fix: return `minC: heatDomeHotDayThresholdC()` and have the tool/observation
  publish the band, or delete the export and update the doc.

#### HD-12. The published heat-spike band duplicates its source constants and names the wrong owner

- Evidence: `HEAT_SPIKE_PUBLISHED_PROBABILITY_PCT/MIN/MAX` are hard-coded in
  `observe-views.ts:677-679` instead of importing `HEAT_SPIKE_*` from
  `weather.ts:263-267`; the basis string (observe-views.ts:1075-1076) says the
  draw is in `dailyWeather`, but it is applied by
  `applyClimateRegime`/`applyClimateRegimeState` (weather.ts:1374-1385,
  1435-1437, 1974-1976).
- Fix: import the constants and correct the basis text.

#### HD-13. `heatDome.armed` uses a different extreme-pack fallback than the trigger

- Evidence: `projectWeatherView` passes `state.climate?.enabledExtremePack ?? []`
  (`observe-views.ts:2262-2268`) and `climateView.enabledExtremePack` is `[]`
  when absent (4521), while the trigger and `get_extreme_outlook` fall back to
  `runConfig` then `DEFAULT_ENABLED_EXTREME_PACK` (`events.ts:767-770`;
  `registry/events.ts:118-121`).
- Fix: add one `enabledExtremePackFor(state)` helper in `events.ts` and use it
  in all three places.

#### HD-14. No watch/warning staging for the dome

- Evidence: `stagedEventNotices` explicitly skips `heat_dome`
  (`events.ts:310`), so no `EVENT_WATCH`/`EVENT_WARNING` is posted; the first
  dome notice is the onset notice (1063-1075). `get_extreme_outlook` gives only
  today's streak.
- Fix: when armed, emit a dome watch/warning once the current streak plus the
  seeded forecast can reach the threshold, with `enablingTool:
  'get_extreme_outlook'`.

#### HD-15. The flowering-heat alert ignores the dome band

- Evidence: `observe-alerts.ts:1346-1377` recomputes the crop-rule factor from
  `FLOWERING_HEAT_RULES` only; agronomy additionally applies
  `(1 - domeLossPerDay)` (`crop-kill-gates.ts:172-187`).
- Fix: read the active dome band into the alert (or label the number
  "crop-rule only, dome band applies additionally").

#### HD-16. `EVENT_MAGNITUDES.heat_dome` is unused, and the `heat_wave` catalog event is inert

- Evidence: `EVENT_MAGNITUDES.heat_dome` (`events-breadth.ts:20`) has no dome
  consumer; `impactBandMidpoint` is a fixed midpoint
  (`events.ts:382-393`, `851-862`, `904-912`). The catalog `heat_wave` event
  (`events.json`) gets an event record but no temperature uplift or crop
  effect in `createEventSystem` (only `heat_dome` branches at 851-862).
- Fix: record `eventMagnitude('heat_dome', severity, rawSeverity)` on the dome
  and scale the band from it, and either give `heat_wave` the same uplift
  branch or remove it from the catalog.

#### HD-17. Two `activeHazardCount` authorities in the observation

- Evidence: `projectExternalities` publishes
  `currentActiveEvents.length + open incidents` (`observe-views.ts:2154-2156`),
  while `get_disaster_campaign` uses
  `activeHazardCount(state, active, campaignId)` (`registry/events.ts:222`;
  `events.ts:1397-1426`), which de-duplicates campaign steps.
- Fix: import and use the engine helper in `projectExternalities`.

#### HD-18. Two probability authorities for one hazard (old L1)

- Evidence: `catalog/data/events/events.json` heat_dome
  `annual_probability: 0.1667` versus
  `calibrated-weather.ts#extremeAnnualProbability('heat_dome')` = 1/6; the
  trigger now reads only the calibrated value (`events.ts:776-781`).
- Fix: derive the catalog value from the calibrated return interval (or assert
  equality at load); do not keep an unread duplicate.

#### HD-19. Compounding reads one event's stale stamp (old L2)

- Evidence: `events.ts#compoundLossFactor` (1428-1441) returns the first active
  event's stamped `compoundFactor` rather than recomputing from the live
  overlap; stamps are written at creation (917-923).
- Fix: `return compoundEventFactor(activeHazardCount(state))` at read time and
  keep the stamp only for replay stability.

#### HD-20. July-only band is opt-in (old L3)

- Evidence: `heatDomeLiveBand` is consulted only under
  `liveHazardTriggersEnabled` (`events.ts:818-824`;
  `run-config.ts#liveHazardTriggersEnabledFor`, 310-312, defaults false).
- Fix: enforce the month band by default, or publish the opt-in state and the
  live months in `get_extreme_outlook` and `weather.heatDome`.

## Checked and working

- The dome is catalogued with a 6-year return interval and a 1-in-6 seeded
  arm draw (`calibrated-weather.ts:353-367`, `440-460`;
  `events.ts:648-658`).
- The trigger is a real consecutive-day streak over seeded weather, `>=` the
  5-day requirement, at Night only (`events.ts:626-645`, `791-796`).
- The event raises tMax by 5-9 C and that uplift reaches agronomy heat stress,
  flowering kill gates, ET and drydown exactly once (`weather.ts:2014-2027`,
  `2098-2121`).
- The pollination band reaches flowering quality in both whole-field and zone
  paths (`crop-kill-gates.ts:172-187`; `agronomy.ts:1620-1627`, `1913`,
  `2166-2168`; `crop-zones.ts:720-758`).
- `activeHazardCount`/`compoundEventFactor` bound compounding at 2x, and
  `compoundLossFactor` is consumed in the agronomy quality fold
  (`events.ts:1397-1450`; `agronomy.ts:1620`, `2020-2032`).
- Armed catalog events and compound campaigns give a dome path even when the
  weather draw misses (`events.ts:357-411`, `874-915`;
  `registry/events.ts:240-364`).
