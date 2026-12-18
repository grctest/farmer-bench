# Findings and fixes

Severity-ranked. Every finding cites a current file/symbol pair and its live-caller chain; no runtime probe was run (operator forbade tests and the fixed-seed dispatcher probe), so all evidence is static and source-verified.

**Counts: 3 Medium, 4 Low (7 total).** No High/Critical finding. The suspected seam — capital scored while the tightened multiplier never reaches advice — is **not confirmed**.

---

## F1 — MEDIUM: main status view omits sensor state, multiplier, `buy_sensor` and the sensor NAV line

- **Where:** `src/farmbench/engine/observe.ts#buildObservation` `infoView` (lines 4114–4221), returned as `observation.info` at line 4356.
- **Observed:** the info view publishes `availableSubscriptions` (`enablingTool: 'subscribe'`, line 4151), `adviceSources`, `adviceReads` and a single `noiseMultiplier` from `subscriptionNoiseMultiplier` (line 4138). It never reads `infoNetwork.sensors` or `state.sensors`, publishes no combined sensor multiplier, never names `buy_sensor`, and has no `sensors` NAV line. `src/farmbench/engine/profit-opportunities.ts` offers a `subscribe` opportunity (line 400) but no `buy_sensor` one.
- **Live caller chain:** `buildObservation` → provider prompt/session observation → agent status view; contrast `src/farmbench/tools/registry/info-economy.ts#get_info_network` (via `informationNetworkSnapshot`) and `get_sensors`, which do list sensors.
- **Impact:** an agent that reads only its per-round status cannot discover the purchasable hardware, its noise effect, or that a purchase changed anything; the fidelity change is invisible unless it calls a dedicated tool.
- **Fix:** in `buildObservation`'s `infoView`, add `sensors: activeSensors(infoNetwork.sensors, current)`, a `sensorNoiseMultiplier(...)` beside the subscription multiplier, a per-field `moistureNoiseMultiplier(...)` from `state.sensors`, `sensorEnablingTool: 'buy_sensor'`, and a `sensors` component copied from `reconcileNavBreakdown(nav)`.

## F2 — MEDIUM: always-on forecast bands never narrow from an owned weather station

- **Where:** `src/farmbench/engine/observe-alerts.ts#publishedForecastBand` (lines 2095–2112) and `#forecastBandDay` (2115–2131); producers `src/farmbench/engine/observe-views.ts` lines 2356, 3740, 3822, labeled by `src/farmbench/engine/observe.ts#buildObservation` lines 4241–4285.
- **Observed:** these call `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence` directly and copy intervals with the explicit note "nothing re-drawn or re-scaled". No `weatherSensorMultiplier`, no `tightenForecastInterval` on this path. Meanwhile `src/farmbench/tools/registry/observe.ts#get_weather_forecast` (lines 540–583) does apply `tightenForecastInterval(interval, weatherSensorMultiplier(info.sensors, current))`.
- **Live caller chain:** `buildObservation` → `observe-views.ts#weatherView/fieldView` → `observe-alerts.ts#forecastBandDay/publishedForecastBand` → `weather.ts#forecastWeatherWithConfidence`. So `weather.forecastBand`, `weather.forecastOutlook`, field `weatherOutlook.band` and spray-band readouts stay at unowned-sensor width after buying a station.
- **Impact:** the agent's default, always-visible uncertainty contradicts the dedicated forecast tool; a weather station appears to do nothing on the surface the agent reads every round.
- **Fix:** add an optional `fidelity` to `observe-alerts.ts#forecastBandDay`, apply `tightenForecastInterval` to each confidence variable (physical `minimum` for bounded variables) before `publishedForecastBand`, and pass `weatherSensorMultiplier(state.extendedSystems?.infoNetwork?.sensors, current)` from `observe-views.ts` at lines 2356, 3740 and 3822.

## F3 — MEDIUM: two sensor stores with no cross-store invariant

- **Where:** `src/farmbench/tools/registry/info-economy.ts#buy_sensor` writes both `extendedSystems.infoNetwork.sensors` (lines 399–402) and `state.sensors` via `src/farmbench/tools/registry/info-records.ts#toSensorState` (lines 403–410). Only `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertSensors` (called at line 72, defined at line 85) validates `state.sensors`.
- **Live caller chain / split:** info list → `info-sensors.ts#sensorNoiseMultiplier`, `weatherSensorMultiplier`, `marketSensorMultiplier` → `info-economy.ts#scout_field_visit`, `#run_strip_trial`, `info-advice.ts#get_advice`, `observe.ts#get_weather_forecast`, `imagery.ts:171`, `observe.ts#informationNetworkSnapshot`; mirror → `sensor-irrigation.ts#moistureNoiseMultiplier`/`#sensorIrrigationAdvice` (via `crop-animal-expansion.ts#schedule_irrigation`), `#advanceSensorDriftNight` (via `machinery-system.ts:682`), `#recalibrate_sensor` (via `machinery-repair.ts#recalibrate_sensor`) and `scoring.ts#sensorCapitalCents`.
- **Impact:** a state transform or future writer that keeps `state.sensors` but drops `infoNetwork.sensors` still scores capital and irrigation fidelity while silently losing weather/market fidelity; nothing fails loudly.
- **Fix:** add a hub invariant beside `assertSensors` in `invariants-sensing-marketing-water.ts`: for each active `extendedSystems.infoNetwork.sensors` row require a `state.sensors` row with equal `id`, `sensorId`, install date and expiry, and vice versa. Or make `sensorIrrigationAdvice`/`sensorCapitalCents` read `infoNetwork.sensors` as the single authority and derive the bounded mirror on read.

## F4 — LOW: sensor NAV cliff-edges to zero at expiry and leaves a stale equipment debit

- **Where:** `src/farmbench/engine/scoring.ts#sensorCapitalCents` (lines 361–381) adds full `definition.costCents` until `compareInfoDates(current, expires) > 0`, then zero. `src/farmbench/tools/registry/info-common.ts#payCash` debited `equipment` at purchase (info-economy.ts lines 393–398). `sensorResidualCents` is used only as the unknown-id fallback (scoring.ts line 370).
- **Live caller chain:** `computeDetailedNav` (`scoring.ts:817`) → `breakdownNav` (line 905) → nav total (line 964) → `get_nav_breakdown`/`navFor`; forced basis applies 0.5 haircut (line 1067).
- **Impact:** NAV drops discontinuously and the ledger can carry a dead asset with no disposal entry. Not a no-op — capital is scored while in lifetime.
- **Fix:** depreciate by remaining catalog life (`costCents * remainingLifeShare`, bounded by `sensorResidualCents(kind)`) instead of a step, and post an expiry disposal/write-down in the sensing Night path (`sensor-irrigation.ts#advanceSensorDriftNight`) or finance Night sweep.

## F5 — LOW: `get_sensors` over-promises; `scout_field_visit` duplicates the focus→kind map and drops rain gauge for moisture

- **Where:** `src/farmbench/tools/registry/info-economy.ts#get_sensors` description (lines 433–435) promises "the current observation-noise multiplier by focus" but its `data` (lines 442–460) has no per-focus multiplier. `scout_field_visit` (lines 679–685) inlines `focus === 'moisture' ? ['weather_station', 'soil_probe'] : ...`, omitting `field_sensor`; the published `src/farmbench/engine/info-sensors.ts#sensorKindsForFocus('moisture')` (lines 226–229) includes `field_sensor`.
- **Live caller chain:** `sensorKindsForFocus` → `scoutingSensorMultiplier` → `src/farmbench/tools/registry/field-work.ts:848` (pest scouting); `scout_field_visit` uses its own copy. So a rain gauge tightens the agronomy scouting helper but not an explicit moisture scouting visit, despite its catalog description.
- **Fix:** return a per-focus multiplier map from `get_sensors` using `sensorNoiseMultiplier`/`sensorKindsForFocus` (or correct its description); replace the inline switch in `scout_field_visit` with `sensorKindsForFocus(focus)`, or document why rain gauge is excluded from root-zone moisture reads.

## F6 — LOW: `forecastWeatherWithConfidence` carries no fidelity contract

- **Where:** `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence` (lines 690–731) vs `#tightenForecastInterval` (lines 1778–1794).
- **Live caller chain:** `get_weather_forecast` and `publishedForecast` pass a multiplier explicitly; `observe-alerts.ts#publishedForecastBand` does not (see F2). Nothing in the function signature enforces or documents that callers must tighten.
- **Impact:** any new call site can silently publish untightened bands, which is the current observation path.
- **Fix:** add an optional `fidelity?: number` applied via `tightenForecastInterval` inside `forecastWeatherWithConfidence`, or at minimum add a JSDoc line stating the mandatory caller contract next to `tightenForecastInterval`.

## F7 — LOW: no committed seed-1 A/B artifact for sensor purchase

- **Where:** `lat.md/scoring.md#Evidence and counterfactual lanes` commits 24 persona lanes and 120 environmental lenses on a fixed seed; no sensor A/B appears in `docs/reference/scripted-year-baseline.json`. `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice` (lines 238–268) and `scoring.ts#sensorCapitalCents` are the measured seams.
- **Impact:** the exact `advisedMm`, band-width and NAV deltas from a seed-1 purchase are not published, so a regression in the fidelity chain is not caught by committed evidence.
- **Fix:** add a scripted seed-1 purchase/no-purchase pair through the fixed-seed dispatcher recording `advisedMm`, `confidencePct`, `get_weather_forecast` band widths, `get_advice` bands and both NAV bases; commit it with the other counterfactual artifacts. Do not add a second settlement multiplier.

---

## Confirmed working (no finding)

- `buy_sensor` is exposed, routed, a real cash debit, catalog-priced, duplicate-guarded (`info-economy.ts#buy_sensor`; `registry.ts:145,223`; `dispatcher.ts#invokeToolCore`).
- Ownership persists in both stores; drift and recalibration are live (`sensor-irrigation.ts#advanceSensorDriftNight`, `machinery-repair.ts#recalibrate_sensor`).
- `sensorNoiseMultiplier` has live callers and drops on purchase; `moistureNoiseMultiplier` changes `sensorIrrigationAdvice` → a real `schedule_irrigation` work order.
- `get_weather_forecast` and `get_advice` narrow bands from an owned station.
- `sensorCapitalCents` is a live, reconciled, agent-visible NAV bucket with the correct 0.5 forced-liquidation haircut.

## Resolved since prior audit

The prior audit in this folder (`findings-and-fixes.md`, dated 2026-12-16) recorded F1–F5 (split stores, NAV cliff, no sensor parameter in `forecastWeatherWithConfidence`, stale ledger asset, no sensor factor in observation). **None has been resolved** in the current source: the same file/symbol pairs and line ranges still exhibit them (F1→F3 here, F2→F4, F3→F6, F4→F4, F5→F1). Three findings are new or sharpened relative to that report: **F2** (the always-on observation bands specifically, not just the function signature), **F5** (the `get_sensors` over-promise and the inline moisture focus→kind divergence), and **F7** (missing committed seed-1 A/B). The prior verdict that the suspected seam is "not confirmed" remains correct.
