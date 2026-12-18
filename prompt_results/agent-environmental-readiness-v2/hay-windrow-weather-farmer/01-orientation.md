# Stage 1 — Orientation

**Question.** Do status tools expose seeded cuts, windrow moisture, storage lots and
capacity, and the feed budget **before** a cut is chosen?

Design intent: `lat.md/crops.md#Forage enterprise` requires `manage_forage` status, the
feed budget (`setForageBudget`/`forageCoverDays`), alerts (`forageAlerts`) and the storage
bands (`lat.md/crops.md#Forage enterprise` on `FORAGE_STORAGE`) to be readable up front;
`lat.md/environmental-systems.md#Environmental readiness integration` requires that
environmental quality reach the agent through `buildObservation`.

## What works (source-verified)

- `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` — `manage_forage
  action=status` returns `windrows` (from `projectForageWindrows`: `moisturePct`,
  `qualityPct`, `rainHits`, `status`, `daysToBaleWindow`, `safeMoistureBandPct`,
  `cutMoistureBandPct`, `cureAdvice`), `lots` (moisture, quality, quantity,
  `combustionRiskPct`, `testedRfv`), `availableKg`, `coverDays`, `budget`,
  `budgetClosure`, `emergencyFeedLots`, `pendingTests`, `alerts`, `bands`, and
  `labTurnaroundDays`. This is a genuine pre-cut read; it mutates nothing.
- `src/farmbench/engine/forage.ts#forageAlerts` surfaces `forage:ready`, `forage:rain`,
  `forage:combustion` and `forage:cover` alerts from persisted fields; they are joined
  into the dashboard observation at `src/farmbench/engine/observe-views.ts#...` (line
  5060) and into status at `registry-work-order-forage.ts:337`. Risk is visible **before**
  the bale, as the lens requires.
- `src/farmbench/engine/observe.ts#buildObservationTail` publishes an `eligibleCrops`
  list, `storageBands`, a `cutWindow` verdict, projected windrows, `earlyCutPremium` and
  price factors with `enablingTool: 'manage_forage'` (lines 568–595). So the same
  information reaches the tool surface and the observation consistently.
- Storage **capacity** is exposed, but by a different tool:
  `src/farmbench/tools/registry/storage.ts#storageIntakeRuleReadout` (lines 187–203)
  returns `capacityKg`, `occupiedKg`, `availableKg`, `atCapacity` for every
  `FORAGE_STORAGE` kind, derived from `FORAGE_STORAGE_CAPACITY_KG`. `manage_forage
  status` itself only publishes `monthlyLossPct` and `costCentsPerKg` per kind, not
  capacity. An agent can therefore see capacity via `get_storage_status`, but not in the
  single forage card.

## Broken / missing for an agent

1. **[High] The 7-day forecast in both status reads throws near year end.**
   `registry-work-order-forage.ts:268-270` and `observe.ts:568-570` build the forecast with
   `dailyWeather(seed, clock.day + offset)` for `offset` 0..6. `dailyWeather`
   (`src/farmbench/engine/weather.ts#dailyWeather`, line 424) throws
   `RangeError('day must be between 1 and 365')` when the day exceeds 365. On days
   360–365 of **every** year `manage_forage action=status` and `buildObservation` throw;
   `src/farmbench/runner/play.ts#playBriefing` calls `buildObservation(state)` unwrapped.
   This kills orientation exactly when the winter feed budget and the last bale decisions
   matter. See F1.
2. **[High] The forecast is future truth, not the skill-limited outlook.**
   The same two call sites use `dailyWeather` (seeded truth), whereas
   `lat.md/weather.md#Forecasts` defines the agent surface as `forecastWeather` /
   `forecastWeatherWithConfidence` with p10/p50/p90 bands and horizon-dependent noise,
   and `README.md` promises "no free oracle". The projection therefore gives the agent
   perfect foresight of rain and humidity for the whole curing window. See F2.
3. **[Medium] The published cut band contradicts the windrow truth.** Status publishes
   `cutMoistureBandPct: [20,30]` for alfalfa (from the catalog
   `typical_harvest_moisture_pct`), but `beginForageCut` seeds a windrow at 55–88%
   moisture. An agent reading the band cannot reconcile it with the windrow it holds.
   See F3.

## Fix

- Clamp/wrap the forecast day before calling the weather generator; prefer the published
  `forecastWeatherWithConfidence` with `issuedDay = clock.day` and carry its interval
  into `cureAdvice`/`rainRiskDays`. Concretely: replace the two `[0..6].map(dailyWeather)`
  arrays with a helper that resolves `targetDay = Math.min(365, clock.day + offset)` and
  returns a `WeatherForecast` point + bands.
- Add `capacityKg`/`availableKg` to `manage_forage status` `bands.storage` (from
  `FORAGE_STORAGE_CAPACITY_KG`), so the cut→bale card is self-contained.
