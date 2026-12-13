# Findings and fixes - humidity, leaf wetness and disease

Ranked Critical / High / Medium / Low. Source-verified unless marked committed-artifact. No runtime
probe was authorized or run: every claim is read from source or a committed reference artifact.
Counts: Critical 0, High 0, Medium 5, Low 5.

The ids HL-01 through HL-04 are kept from the matching audit because `docs/issue-registry.json`
references them by id; HL-05 through HL-10 are new this pass.

---

## HL-01 - The humidity-leaf-wetness reference lens is a synthetic yield patch

- **Severity:** Medium
- **Evidence class:** committed-artifact
- **Location:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#cropLens`
  (`lifecycle-drivers-environmental.ts:528-542`), the spec at
  `lifecycle-drivers-environmental.ts:865-871`, `#cropTransform` (`:312-321`),
  `#pairedCropStand` (`:283-310`); `docs/reference/scripted-year-baseline.json`.
- **Why:** the humidity lens patches the first field's stand to 160 bu in the careful arm and 65 bu
  in the control. Humidity, leaf wetness, disease pressure and spray decisions are never touched,
  the delta is the NAV of the yield difference (`deltaCents: 1520000`), and the spec does not set
  `proxy: true`. The `carefulHash` (`3e9509...`) is identical to every other crop-yield lens, which
  proves both arms share one transform. An agent or reviewer can mistake this for evidence that
  disease management pays.
- **Exact fix:** build a paired weather/disease lens that varies regime or humidity through the real
  agronomy tick with an identical stand and one arm spraying at threshold, and record the harvested
  grade/NAV delta; or set `proxy: true` and rename the seam to "growing crops yield".
- **Positive regression scenario:** the disease-paired lens shows a non-zero delta only when
  humidity/wetness differs between arms, and a threshold-spray arm beats no-spray on a wet seed.
- **Negative regression scenario:** with identical weather both arms hash identically and delta is 0.

---

## HL-02 - Scout card's quality and expected loss ignore the humidity signal its own epidemiology block uses

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/field-work.ts#scout_field` (`field-work.ts:698-1027`),
  the `pestPressureComponents` call at `field-work.ts:747-753`, `pestEpidemiologyAdvice` at
  `field-work.ts:823-839`; `src/farmbench/engine/agronomy.ts#pestWeatherInputFor`
  (`agronomy.ts:979-991`, used at `:1633`).
- **Why:** the agronomy tick passes `weather: pestWeatherInputFor(localWeather)` into
  `pestPressureComponents`, but `scout_field` does not. The scout's `pestQuality`,
  `expectedLossPct` and generic `advice` are therefore weather-blind, while the `epidemiology`
  block on the same card derives leaf wetness from field weather and forecasts pressure. On a wet,
  humid day the two halves of the card can disagree, and the agent may hold when wetness pressure
  is high.
- **Exact fix:** add
  `weather: pestWeatherInputFor(fieldWeather(weatherForRunDay({ seed, climate: state.climate, yearIndex, day: state.clock.day }), seed, fieldId, state.clock.day, microclimate))`
  to the `pestPressureComponents` options at `field-work.ts:747-753`; the zone override can stay.
- **Positive regression scenario:** on a wet humid day the card's expected loss is higher than on a
  dry day for the same stand and stage.
- **Negative regression scenario:** a dry day reproduces the current quality number and the card
  still reports the same economic threshold.

---

## HL-03 - Advisory pressure accumulator and settled pressure use different bases

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/pests.ts#advancePestPressureAccumulator`
  (`pests.ts:139-...`), `#createPestPressureAccumulator`, `#pestPressureIncidentView`; consumer
  `src/farmbench/engine/agronomy.ts#pestPressureComponents` (`agronomy.ts:863-971`).
- **Why:** the accumulator is the observation-only basis for `pestIncidentAdvisory` (rebuilt from
  persisted scouting history), while the live tick recomputes from fixed baselines each day
  (`{weeds: 0.1, insects: 0.08, disease: 0.05}` at `agronomy.ts:915`). Consecutive wet days compound
  in the advisory readout but not in the settled pressure. An agent reading the incident view can
  see a higher pressure than settlement will use.
- **Exact fix:** document the basis difference on the incident view, or seed the daily computation
  with the persisted `stand.infectionPressure` so both share one carry-over.
- **Positive regression scenario:** three consecutive wet days produce a strictly higher settled
  pressure than one wet day.
- **Negative regression scenario:** a dry day decays toward the baseline and never exceeds
  `PEST_PRESSURE_CAP_BASIS_POINTS`.

---

## HL-04 - Greenhouse humidity helpers bypass the regime-aware weather resolver

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight`
  (`greenhouse-climate.ts:432`), `#greenhouseDiseaseFactorForDay` (`:243`),
  `#greenhouseSettlementDiseaseFactor` (`:277`); single resolver
  `src/farmbench/engine/weather.ts#weatherForStateRead` (`weather.ts:2035-2067`).
- **Why:** all three call `weather.ts#dailyWeather(seed, day)` directly, while the agronomy tick
  resolves weather through `weatherForRunDay` -> `weatherForStateRead`, which applies the active
  climate regime (and storm gust). In a drought/heat/wet regime the greenhouse humidity risk is
  computed from unshifted normal weather and can disagree with the day the rest of the farm sees.
- **Exact fix:** pass the resolved `DailyWeather` (or `state.climate` plus `yearIndex`) into the
  greenhouse night pass and both disease helpers instead of re-drawing from the seed; keep the
  neutral-regime result bit-identical.
- **Positive regression scenario:** under a wet regime the greenhouse humidity factor is higher than
  under the neutral regime for the same day.
- **Negative regression scenario:** the neutral regime reproduces the current factor exactly.

---

## HL-05 - Stand leaf-wetness/infection telemetry latches and never clears

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/agronomy.ts:1934-1936` (the `infectionPressure > 0` spread),
  `src/farmbench/engine/crop-zones.ts#withStandTelemetry` (`crop-zones.ts:1817-1828`), fields declared
  at `src/farmbench/engine/phenology.ts:213-216`; consumers
  `src/farmbench/engine/crop-completion-harvest.ts:948-1028`,
  `src/farmbench/engine/crop-zone-commit.ts:516-533`,
  `src/farmbench/engine/scouting.ts#scoutingTruth` (`scouting.ts:74-83`),
  `src/farmbench/tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice` (`:160-172`).
- **Why:** the agronomy tick writes `{ infectionPressure, leafWetnessHours }` only when pressure is
  above zero. `withStandTelemetry` patches only defined keys, so when a dry spell or stage change
  drives pressure to exactly 0 the previous wet-day pair stays on the stand. The fields are
  documented as the latest values. Harvest then prices a stale pressure (quantity and grade), the
  infection alert stays raised, and the scout's threshold decision keeps advising treatment.
- **Exact fix:** write the pair unconditionally
  (`{ infectionPressure, leafWetnessHours: leafWetnessHoursValue }`) at `agronomy.ts:1934-1936`, or
  explicitly clear both when the recomputed value is 0; leave `withStandTelemetry`'s defined-only
  contract for other keys unchanged.
- **Positive regression scenario:** after three dry days following a wet week,
  `stand.infectionPressure` is 0, the harvest disease factor is 1.0 and no `crop:infection` alert is
  raised.
- **Negative regression scenario:** on consecutive wet days the persisted values equal today's
  recomputed values and the harvest factor is unchanged.

---

## HL-06 - Free weather forecast and storage aeration read are regime-blind

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/observe.ts#observeToolEntries` `get_weather_forecast`
  (`observe.ts:496-...`, forecast call at `:551-556`); `get_storage_status` at
  `observability.ts:259-268`; contrast `src/farmbench/engine/observe-views.ts:1873-1884` and
  `src/farmbench/engine/observe-alerts.ts:2029-2038`.
- **Why:** `forecastWeatherWithConfidence` accepts field options carrying `climate`/`yearIndex`, and
  the observation forecast and pest forecast pass them, but the free `get_weather_forecast` tool
  does not. `get_storage_status` calls `dailyWeather(seed, day)` directly. Under an active regime an
  agent planning a spray or aeration from these reads sees neutral weather while settlement uses
  the regime-shifted day, so its humidity/rain decisions can be wrong.
- **Exact fix:** pass `{ climate: state.climate, yearIndex: state.clock.yearIndex }` (plus the field
  profile when field-scoped) at `observe.ts:551-556`, and resolve `get_storage_status` weather
  through `weatherForStateRead`.
- **Positive regression scenario:** under a wet regime the forecast's rain/humidity band differs from
  the neutral regime and matches `get_observation`'s `forecastOutlook` for the same target day.
- **Negative regression scenario:** with no persisted regime the forecast and aeration equilibrium
  moisture are unchanged.

---

## HL-07 - Field microclimate adjusts temperature and rain but keeps regional humidity

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/weather.ts#fieldWeather` (`weather.ts:848-904`, spread at
  `:895-903`), consumed by `src/farmbench/engine/crop-zones.ts#cropWeatherStress`
  (`crop-zones.ts:1916-1925`).
- **Why:** `fieldWeather` perturbs `tMinC`, `tMaxC` and `precipMm` for elevation, frost pocket and convective cells, but `relativeHumidityPct` is copied unchanged from the regional day. Leaf wetness then mixes local temperature/rain with regional humidity, so a colder wetter pocket does not get its own dew credit and a drier ridge keeps the regional humidity.
- **Exact fix:** recompute `relativeHumidityPct: relativeHumidityForDay(seed, day, { tMinC, tMaxC, precipMm })` after the field adjustments in `fieldWeather`, or document that humidity is intentionally regional-only and publish that in the tool readout.
- **Positive regression scenario:** a cold frost-pocket field on a clear night reports higher local humidity and at least as many leaf-wetness hours as the regional value.
- **Negative regression scenario:** a neutral-profile field reproduces today's regional humidity and wetness exactly.

---

## HL-08 - Field microclimate readout omits relative humidity

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/observability.ts#getFieldMicroclimate`
  (`observability.ts:2377-2449`), local weather at `:2421-2429`, regional precip at `:2430`.
- **Why:** the tool promises local weather versus the regional signal, but publishes only
  temperature, precipitation and wind. Humidity - the variable that drives leaf wetness - is
  missing, so an agent cannot see the local humidity it is being judged on.
- **Exact fix:** add `relativeHumidityPct: local.relativeHumidityPct` beside `windMs` and the
  regional RH beside `regionalPrecipMm`.
- **Positive regression scenario:** the row shows local and regional humidity and they differ on a day with a microclimate profile.
- **Negative regression scenario:** existing keys and values are unchanged; a field without a profile still returns the id-derived centroid.

---

## HL-09 - Pest alert pools all guilds from one scout entry

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/pests.ts#pestScoutingAccumulatedPressure`
  (`pests.ts:249-275`), `#pestObservationAlerts` (`pests.ts:634-699`);
  `src/farmbench/tools/registry/field-work.ts#scout_field` entry at `field-work.ts:915-940`.
- **Why:** the accumulated pressure is the max over the last seven days of history regardless of each entry's focus, and it is passed to weeds, insects and disease alike. A high weed scout can raise a disease alert naming a disease profile and recommending `spray_field`. The scout history entry also stores a single `max(weeds, insects, disease)` pressure instead of the per-guild values the tool returns.
- **Exact fix:** store per-guild pressures on the scouting entry and filter accumulated pressure by the guild being evaluated (or carry `focus`/`profileId` into the function).
- **Positive regression scenario:** a weed-only high-pressure scout produces no disease alert; a disease scout above threshold produces one.
- **Negative regression scenario:** a single-guild entry (only disease present) still produces the same alert id and message as today.

---

## HL-10 - Zonal disease pressure is not fed by the humidity infection chain

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/crop-zones.ts#cropWeatherStress` (`crop-zones.ts:1861-1972`,
  whole-field stand write), `src/farmbench/engine/crop-zone-commit.ts#applySpilloverProducer`
  (`crop-zone-commit.ts:1674-1716`), `src/farmbench/engine/state/realism-contracts.ts:26`,
  `src/farmbench/tools/registry/field-work.ts:754-761`,
  `src/farmbench/tools/registry/observability.ts:1349`,
  `src/farmbench/engine/spatial/grid-tick.ts:692`.
- **Why:** infection pressure is written only to the whole-field stand. Zone `diseaseLevel` is only spread from pre-existing zone values, so on a multi-zone field it stays 0/null for humidity-driven disease. Zone-scoped scouting reads `zone.diseaseLevel`, and zone rows in `get_field_status` publish it, so the zonal agent surface reports no disease while the whole-field surface reports real pressure.
- **Exact fix:** when writing stand telemetry (or during zone commit), write the stand `infectionPressure` into each zone's `diseaseLevel` scaled by the zone's share, then let `spreadPestZoneToZone` act as the spatial kernel on top.
- **Positive regression scenario:** a zone-scoped scout on a stand with infection pressure 0.4 reports a non-zero zone disease level.
- **Negative regression scenario:** a field with no disease profile keeps zone `diseaseLevel` at 0 and its zone rows hash identically to today.
