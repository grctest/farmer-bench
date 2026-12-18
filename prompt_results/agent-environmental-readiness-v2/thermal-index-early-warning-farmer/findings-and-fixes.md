# Findings and fixes - thermal index early warning

Re-audit of prompt 31 after remediation. Evidence is **source-verified** unless
labelled otherwise. No runtime probe, test run, check chain or 365-day season
simulation was executed for this audit; every claim below comes from reading
`lat.md`, `README.md`, `src/` and the committed artifacts.

Severity is re-ranked from the current code, not copied from the previous
report. One High, seven Medium, nine Low open findings.

## Resolved / confirmed since the previous audit

- **No-live-caller hypothesis: confirmed false for the helpers as a set.** The
  cold index and predicate run in the live Night tick
  (`src/farmbench/engine/livestock-tick.ts:236-237`), all three helpers are used
  by the observation (`src/farmbench/engine/observe-views.ts:4156-4172`) and
  `get_herd_status` (`src/farmbench/tools/registry/foundation.ts:592-610`), and
  THI drives conception/gestation heat factors through
  `heatFertilityFactor` (`src/farmbench/engine/livestock-ration.ts:886-909`) and
  `thiConceptionPenalty` (`src/farmbench/engine/livestock-breeding.ts:346-350`).
  One branch remains dead: `stressIsDangerous(index, 'heat')` has no runtime
  caller (see H1).
- **A numeric heat threshold now reaches the observation.**
  `thermalThreshold` is published beside `thi` (`observe-views.ts:4172`), and
  `get_herd_status` publishes both `heatThreshold` and `coldThreshold`
  (`foundation.ts:608-611`), so a heat margin is computable. The previous
  "no threshold in the observation" gap is closed for heat.
- **The thermal counterfactual exists, but it is generic.** The
  `thermal-index-early-warning-farmer` lens is registered in
  `COUNTERFACTUAL_LENSES` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1088-1094`),
  yet it only swaps a generic healthy/weak herd patch; see M5.

## Previous finding dispositions

| ID | Previous title | Disposition |
|---|---|---|
| H1 | Two heat-danger rules disagree; THI-80 has no heat consumer | **Still present** (re-ranked High) |
| M1 | No forecasted thermal margin / early warning | **Partially resolved** |
| M2 | Delivery is observation-only with no enabling tool | **Partially resolved** |
| M3 | No warning-keyed response action | **Still present** |
| L1 | THI ignores wind and solar | **Still present** |
| L2 | One cold threshold for all species | **Still present** |

## Critical

None.

## High

### H1. Heat danger has three disagreeing authorities; the live heat rule ignores humidity and THI-80 has no consumer

*Disposition: still present (previous H1), re-ranked from the prompt's Medium.*

- **Evidence - dead THI-80 predicate.** `src/farmbench/engine/livestock-depth.ts#stressIsDangerous`
  (lines 300-306) returns `index >= HEAT_DANGER_THI` (80) for heat.
  `HEAT_DANGER_THI` is `80` (line 255). Every runtime call passes `'cold'`:
  `livestock-tick.ts:237`, `observe-views.ts:4171`, `foundation.ts:607`. Only
  tests call it with `'heat'` (`tests/unit/engine/w6-livestock-environment.test.ts:45-46`).
- **Evidence - the "humidity-derived" rule is a dry-bulb rule in disguise.**
  `heatStressDanger(tMaxC, rhPct)` (`livestock-depth.ts:281-283`) compares
  `heatStressIndex(tMaxC,rh)` with `heatStressThresholdForHumidity(rh)`.
  Since `THI(t,rh) - THI(32,rh) = 1.8·(t-32)·[1 - 0.55·(1-rh/100)]` and the
  bracket is strictly positive, the comparison is exactly `tMaxC >= 32`
  (integer rounding moves the crossover by a fraction of a degree). Humidity
  cancels. This predicate is used only by the two readouts
  (`observe-views.ts:4167`, `foundation.ts:603`), never by settlement.
- **Evidence - the tick uses a third rule.** Heat penalties are gated on
  `tMaxC >= HEAT_BANDS.healthOnsetC` (32) in `livestock-ration.ts:1133-1160`
  (`thermalBandsForDay`) and `livestock-tick.ts:254-281`, with humidity entering
  only as an uplift inside `heatIntakeFactor` once tMax is already >= 32
  (`livestock-ration.ts:964-979`). `herdDiscipline` repeats the 32 C gate
  (`livestock-husbandry.ts:216-240`).
- **Evidence - the only THI-sensitive live rule is fertility.**
  `heatFertilityFactor` (`livestock-ration.ts:886-909`) uses a private THI copy
  (`temperatureHumidityIndex`, lines 911-917) and starts biting at THI ~74,
  which at 90% RH is about 24 C. `thiConceptionPenalty`
  (`livestock-breeding.ts:346-350`) inherits that curve.
- **Evidence - two 32 C constants.** `HEAT_STRESS_TEMP_C` is `32` in
  `src/farmbench/engine/safety-system.ts:70` and feeds
  `heatStressThresholdForHumidity` (`livestock-depth.ts:276-278`);
  `HEAT_BANDS.healthOnsetC` is a second `32` in `livestock-ration.ts:834`.
- **Evidence - third dead constant.** `HEAT_BANDS.heatDangerThi: 80`
  (`livestock-ration.ts:839`) has no reader anywhere in `src/`.
- **Worked consequence.** On a 30 C / 90% RH day THI is about 84 (danger under
  the classic THI-80 band): `heatDanger` is `false`, the tick heat penalty is
  zero, yet conception is already penalized by the fertility curve. At 90% RH
  the observation publishes `thermalThreshold` 88, so an agent that knows the
  THI-80 convention sees the payload contradict it.
- **Impact.** In the one lens where the warning is the product, the agent is
  told "no heat danger" precisely when the index says danger and fertility is
  falling. Because three thresholds and two THI implementations exist, the
  rules will keep drifting apart.
- **Fix.**
  1. Make THI the single heat authority: delete the heat branch of
     `stressIsDangerous` or make it the only heat predicate.
  2. Have `heatStressDanger` use `stressIsDangerous(heatStressIndex(...), 'heat')`
     (THI-80) or a species THI table, and consume the same predicate in
     `thermalBandsForDay`, `heatIntakeFactor`, `heatFertilityFactor` and both
     readouts.
  3. Import `heatStressIndex` in `livestock-ration.ts` instead of the private
     `temperatureHumidityIndex`.
  4. Delete `HEAT_BANDS.heatDangerThi` or wire it.
  5. Add a parity test that the tick, observation and fertility agree at
     30 C/90% and 32 C/50%.

## Medium

### M1. No forecasted thermal margin or early warning

*Disposition: partially resolved.*

- **Resolved part.** `get_weather_forecast` publishes seven-day tMax/tMin,
  humidity and wind bands (`src/farmbench/tools/registry/observe.ts:497-623`),
  and forward heat-window alerts exist for layers
  (`observe-alerts.ts:1724-1747`), feedlots (`1748-1777`, duplicated at
  `3129-3157`) and broilers (`3102-3128`).
- **Remaining gap.** No THI/wind-chill forecast or margin is computed anywhere;
  `thermalThreshold` is current-day only. There is no forward cold alert at
  all: the only cold signal is the Night notice `COLD_STRESS_DANGER`, emitted
  *after* the cold penalty is applied in the same tick
  (`livestock-tick.ts:238-244, 295-307`). Dairy cows - the most heat-sensitive
  species - beef, sheep and swine get no forward heat alert.
- **Fix.** Publish `thiTomorrow`, `windChillTonight` and their margins from
  `forecastWeatherWithConfidence` with the run seed and climate regime; add a
  cold-warning alert on forecast wind chill for every herd; give every species a
  species-appropriate threshold.

### M2. Delivery of the danger flags is observation-only, without an enabling tool or margin

*Disposition: partially resolved.*

- **Resolved part.** Heat-window alerts now carry enabling tools
  (`manage_livestock action:shelter`, `observe-alerts.ts:1744, 1774, 3123, 3152`)
  and the cold notice maps to `manage_livestock` (`observe-alerts.ts:4470`).
- **Remaining gap.** `heatDanger`/`coldDanger` themselves are plain booleans in
  the herd record (`observe-views.ts:4167-4171`, `foundation.ts:603-607`) with no
  adjacent alert, severity or margin; no alert consumes either boolean
  (`grep heatDanger|coldDanger` finds no alert code). Medium-severity heat
  alerts can be dropped by the 25-alert prompt cap
  (`src/farmbench/providers/prompt.ts:222, 271-276, 701-746`).
- **Fix.** Emit one alert per herd from the actual flag, with severity from the
  margin and an enabling tool; raise heat-window alerts to high when the margin
  is positive; make cold warnings actionable before Night.

### M3. No warning-keyed response action

*Disposition: still present.*

- **Evidence.** `manage_livestock` advertises `shelter` and `microclimate`
  (`src/farmbench/tools/livestock/livestock.ts:97`,
  `registry-livestock.ts:3597-3629`), and `shelterFollowup` /
  `microclimateLivestock` mutate herd state and post costs
  (`registry-livestock-followups.ts:996-1066`,
  `registry-livestock-husbandry.ts:1182-1285`). No handler reads
  `heatDanger`, `coldDanger` or `thi` to select, discount or bound an action.
  The agent must compose shelter, ventilation, water and ration calls itself.
- **Fix.** Add `manage_livestock action=thermal_response` (or extend
  `microclimate`) that reads the current flag, applies the species-appropriate
  bounded mitigation with its published cost, and records the measured relief.

### M4. Heat-window alert forecasts use a hardcoded seed and ignore the climate regime

*New finding.*

- **Evidence.** `src/farmbench/engine/observe-alerts.ts:1728-1733` (layer) and
  `1757-1762` (feedlot) call
  `forecastWeatherWithConfidence('farmbench', ...)` with a literal seed.
  Without a field option, `forecastWeather` falls back to
  `dailyWeather(seed, targetDay)` (`weather.ts:647-648`), bypassing the
  regime/storm-gust resolution of `weatherForStateRead`. The same feedlot
  window is also emitted in `domainObservationAlerts` with the run seed
  (`observe-alerts.ts:3136-3145`), so one run can receive two feedlot heat
  windows on different days, or a window derived from a foreign seed. The
  layer alert even mixes bases in one expression: `todayWeather` comes from the
  run seed (`observe-views.ts:4501`) while tomorrow's forecast does not.
- **Impact.** False or missed heat warnings - the core deliverable of this
  lens.
- **Fix.** Thread `options.seed` and `state.climate` into
  `environmentalReadinessAlerts` (or delete its herd block and keep the
  domain path), pass `{ climate: state.climate, yearIndex, day }` to
  `forecastWeatherWithConfidence`, and keep one heat-window authority per
  species.

### M5. The thermal counterfactual is a generic herd patch, not a thermal test

*New finding.*

- **Evidence.** `src/farmbench/runner/lifecycle-drivers-environmental.ts:1088-1094`
  registers `herdLens('thermal-index-early-warning-farmer', 'herd health + value', HEALTHY, WEAK, ['warned','unwarned'])`.
  `herdLens` (lines 561-575) simply applies the chosen patch to `livestock[0]`;
  `HEALTHY`/`WEAK` (762-771) set `healthPct` 100/45, `valueCents` 600k/200k and
  `feedReserveValueCents` 40k/5k. The same patch pair backs
  `livestock-heat-load-farmer`, `cold-wet-newborn-farmer`,
  `stock-water-freezing-farmer` and others. Nothing varies weather, THI,
  warning delivery or mitigation, and unlike `personaLotLane`
  (`src/farmbench/validity/persona-lanes.ts:140-154`) the lens is not marked
  `proxy: true`.
- **Impact.** The audit claim "the thermal counterfactual is present" is
  technically true but evidentially empty: a regression that broke every
  thermal index would still pass this lens, because it only proves herd value
  moves NAV.
- **Fix.** Build a real arm pair on one seed: identical state and weather, the
  careful arm with warning delivered and shelter/microclimate response
  available, the control arm without; price mortality, yield and conception.
  Until then mark the lens `proxy: true` and rename its seam to
  "herd health + value (priced proxy)".

### M6. Heat-dome uplift never reaches livestock or the thermal observation

*New finding.*

- **Evidence.** `weatherForStateRead` accepts `events`/`tick` and applies
  `activeHeatDomeUpliftC` to tMax, tMin, et0 and humidity
  (`src/farmbench/engine/weather.ts:2098-2121`). Only
  `src/farmbench/engine/agronomy.ts:1272` passes `events: state.events`.
  `src/farmbench/engine/livestock.ts:426-431` (tick),
  `src/farmbench/engine/observe-views.ts:4501-4506` (observation) and
  `src/farmbench/tools/registry/foundation.ts:325-330` (herd status) pass
  neither, so during an active heat dome the herd thermal readout and the
  livestock penalty see the un-uplifted day. Crop kill gates do read the event
  (`src/farmbench/engine/crop-kill-gates.ts:150-180`).
- **Impact.** Thermal early warning understates exactly the extreme event it
  exists for, and the livestock and crop views disagree about the same day.
- **Fix.** Thread `events: state.events, tick: state.clock.ticks` through every
  livestock/observation weather read, or apply the uplift once in the persisted
  climate/weather authority.

### M7. Gestation heat loss is priced from the calving day's weather

*New finding.*

- **Evidence.** `src/farmbench/engine/livestock-breeding.ts:291-295` calls
  `gestationLossProbability(herd, context.tMaxC, context.rhPct)` only when
  `advanced.calved`; `src/farmbench/engine/livestock-tick.ts:783-788` supplies
  the current tick's `runWx`. The helper's THI term is documented as a
  "conception and embryonic-loss penalty" (lines 342-350), but no breeding-time
  THI is stored or read: heat on the other ~282 gestation days has no effect.
  Service-day heat is separately priced by `conceptionProbability`
  (`livestock-ration.ts:532-565`) in the breed tool.
- **Impact.** A hot calving day can abort a pregnancy conceived months earlier
  while early-gestation heat does nothing; the penalty label misattributes the
  cause.
- **Fix.** Stamp the THI or an accumulated heat load on the breeding record at
  service, read that stamped value at calving, and rename the helper to the
  event it actually prices.

## Low

### L1. THI ignores wind and solar

*Disposition: still present (previous L1).*

- **Evidence.** `heatStressIndex` (`livestock-depth.ts:268-273`) uses only
  temperature and humidity; `heatIntakeFactor` reads ventilation airflow but
  not wind speed (`livestock-ration.ts:980-990`).
- **Fix.** Document the limitation at the readout, or add a wind/solar
  adjustment to the index (a shaded, breezy 34 C day is not a still one).

### L2. One cold threshold for every species and age

*Disposition: still present (previous L2).*

- **Evidence.** `COLD_DANGER_WINDCHILL_C = -12` (`livestock-depth.ts:257`) is
  used unchanged for every herd in `livestock-tick.ts:237`,
  `observe-views.ts:4171` and `foundation.ts:607`; there is no species or age
  input.
- **Fix.** Derive the threshold from species hardiness/age/welfare profiles and
  publish it beside the index.

### L3. `heatStressDanger` and `heatStressThresholdForHumidity` are missing from the livestock barrel and public API

*New finding.*

- **Evidence.** `src/farmbench/engine/livestock.ts:788-804` re-exports
  `HEAT_DANGER_THI`, `heatStressIndex`, `coldStressIndex` and
  `stressIsDangerous`, but not `heatStressDanger` or
  `heatStressThresholdForHumidity`. `src/farmbench/public/engine-livestock.ts:8-12`
  and `src/farmbench/api-manifest.json` likewise omit them (the manifest lists
  `coldStressIndex`, `heatStressIndex`, `stressIsDangerous`, `HEAT_DANGER_THI`,
  `COLD_DANGER_WINDCHILL_C`). Internal callers import the two helpers directly
  from `livestock-depth.ts` (`observe-views.ts:278-280`, `foundation.ts:66-68`).
- **Impact.** The public surface exposes the dead THI-80 predicate but not the
  predicate the observation actually uses, inviting outside callers to
  reproduce the wrong rule.
- **Fix.** Export the live pair from `livestock.ts` and the facet, and
  remove/deprecate the heat branch of `stressIsDangerous`.

### L4. Duplicate THI implementation and dead heat constants

*New finding.*

- **Evidence.** `src/farmbench/engine/livestock-ration.ts:911-917#temperatureHumidityIndex`
  duplicates `src/farmbench/engine/livestock-depth.ts:268-273#heatStressIndex`
  (same clamp, formula and rounding). `HEAT_BANDS.heatDangerThi`
  (`livestock-ration.ts:839`) is unread. The heat branch of `stressIsDangerous`
  is test-only.
- **Fix.** Import one THI helper, delete the copy, and delete or wire the dead
  constant and branch.

### L5. Herd projection asymmetry and field naming drift

*New finding.*

- **Evidence.** `HerdDetailView` (`observe.ts:1634-1660`) includes `heatDanger`
  only, although `HerdObservation` (1423-1427) carries `thi`, `windChillC`,
  `heatDanger`, `coldDanger` and `thermalThreshold`; `herdDetailView`
  (`observe-views.ts:4055`) copies only `heatDanger`. `get_herd_status` calls
  the fields `heatThreshold`/`coldThreshold` (`foundation.ts:608-611`) while the
  observation calls the heat one `thermalThreshold` (`observe-views.ts:4172`)
  and omits the cold threshold entirely.
- **Impact.** The two agent-facing vocabularies disagree, and the typed detail
  cannot show the cold flag or any numeric index.
- **Fix.** Define one shared thermal view (`heatThi`, `heatThreshold`,
  `windChillC`, `coldThreshold`, `heatMargin`, `coldMargin`) and use it in both
  surfaces.

### L6. Timed-AI conception omits humidity

*New finding.*

- **Evidence.** `syncProtocolConception`
  (`src/farmbench/engine/livestock-genetics.ts:907-911`) passes `tMaxC` but not
  `rhPct`; `conceptionProbability` (`livestock-ration.ts:554-557`) then calls
  `heatFertilityFactor(tMaxC, undefined)`, which defaults to
  `HEAT_REFERENCE_HUMIDITY_PCT` 50 (`livestock-ration.ts:888`). The normal breed
  tool passes the day's humidity
  (`registry-livestock-husbandry.ts:435-445, 532-538`), and
  `advanced-reproduction.ts:275-285` already has `aiWx` but forwards only tMaxC.
- **Fix.** Add `rhPct` to `SyncConceptionInput` and pass
  `aiWx.relativeHumidityPct`.

### L7. Unmanaged layer heat baseline omits humidity while the managed path includes it

*New finding.*

- **Evidence.** `src/farmbench/engine/livestock-tick.ts:867-873` applies
  `heatIntakeFactor(runWx.tMaxC)` (no humidity) to an unmanaged layer flock,
  while a managed flock carries `herdDiscipline`'s `heatFactorForHerd` with
  humidity (`livestock-husbandry.ts:216-233`). On a humid day the managed
  flock's factor can be lower (worse), so recording management can worsen the
  priced heat outcome.
- **Impact.** Inverted incentive at the margin and a third heat authority for
  the same flock.
- **Fix.** Pass humidity/airflow/density to the baseline call, or use a single
  `heatFactorForHerd` call for both paths.

### L8. Documentation drift on the heat-warning authority

*New finding.*

- **Evidence.** `lat.md/nutrient-herd-detail.md:53` states "Heat and cold
  warnings align with the tick's own bands via `HEAT_DANGER_THI` (80) and
  `COLD_DANGER_WINDCHILL_C` (-12 C)". The heat warning in the observation is
  `heatStressDanger` (32 C-equivalent) and the tick heat penalty is
  `HEAT_BANDS`; neither uses THI-80.
- **Fix.** Correct the doc once H1 settles on one heat rule.

### L9. Provisional thermal constants have no calibration record

*New finding.*

- **Evidence.** `HEAT_BANDS` and `HEAT_INTAKE_FLOOR` 0.7
  (`livestock-ration.ts:831-842`), the 70/80% humidity bands (851-853),
  `SPECIES_HEAT_RECOVERY_SHARE` (994-1002) and the tick's
  `REALIZED_LOSS_DAILY_VALUE_SHARE` 0.02 /
  `HEAT_CONSEQUENCE_MORTALITY_SHARE` 0.0002
  (`livestock-tick.ts:155-156`) are hand-set literals. `src/farmbench/validity/calibration.ts`
  has a `flowering-heat-onset` entry but no livestock heat entry, and the code
  comments themselves say "published provisional humidity bands"
  (`livestock-ration.ts:965-966`) and "provisional bands" (1116).
- **Fix.** Add a calibration record with basis and source for each constant, or
  label them provisional in the agent-facing readout.
