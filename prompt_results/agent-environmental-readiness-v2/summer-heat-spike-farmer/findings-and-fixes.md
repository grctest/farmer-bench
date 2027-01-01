# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/environmental-prompts/79-summer-heat-spike-farmer.md`.
Method: static source verification plus fixed-seed (seed 1) runtime probes.
Evidence class: `source-verified` + `runtime-probed` (see
[verification.md](verification.md)).

## Severity-ranked findings

| Id | Severity | Finding | Fix |
|---|---|---|---|
| F-01 | High | **Regime-blind spike probability.** `src/farmbench/engine/weather.ts#heatSpikeUpliftC` rolls a constant `HEAT_SPIKE_PROBABILITY` (0.05) regardless of `state.climate.regime.kind`. Observed seed-1-…-40 mean spike days per seed: `heat` 3.83, `drought` 3.70, `neutral` 4.53, `wet` 4.50, `cool` 3.33 — a heat year is no spikier than neutral. | Introduce `heatSpikeProbabilityForRegime(kind)` (or a catalog `heat_spike` probability), thread the persisted regime kind into `heatSpikeUpliftC`, and keep the 5–9 °C band as the published envelope. |
| F-02 | High | **Orientation pointer goes to a spike-blind forecast.** `spikeProbabilityBand.enablingTool = 'get_weather_forecast'` in `src/farmbench/engine/observe-views.ts#projectWeatherView`/`#projectEnvironmentalDerived`, but `get_weather_forecast` returns no band (`hasSpikeBand: false`) and its point forecast ignores the spike (day-160 forecast 29.0 °C vs truth 34.8 °C, Δ 5.8 °C). `forecastWeatherWithConfidence` reads `dailyWeather` (base-only) when no `fieldId` is supplied. | Either add `spikeProbabilityBand` to the `get_weather_forecast` response in `src/farmbench/tools/registry/observe.ts` and thread `state.climate` + events into the forecast truth, or set `enablingTool` to `get_observation`. Document the forecast as base-climate and publish a `p90 + maxUpliftC` ceiling. |
| F-03 | Medium | **Worker injury projection ignores heat.** `src/farmbench/tools/registry/labor-performance.ts` calls `injuryRiskFor(state, worker, worker.shiftHours)` with the default `heatFactor = 1`; `get_safety_status` computes the real factor (1.224 on seed 1 day 160). The published `get_worker_performance` risk (0.04 %) equals the no-heat risk. | Compute `heatInjuryFactor(weatherForRunDay({...}).tMaxC)` in the tool and pass it to `injuryRiskFor`, matching the Night roll in `src/farmbench/engine/labor-system.ts#rollInjury`. |
| F-04 | Medium | **No worker heat-safety alert and no worker heat mitigation lever.** `src/farmbench/engine/observe-alerts.ts` only maps `id.includes('heat_safety')` to `buy_ppe`; no alert with that id is created. A 34.8 °C spike day produced only a herd `heat_window` alert. No tool reduces `heatInjuryFactor` (only PPE reduces `ppeFactor`). | Emit a `heat_safety` alert when realised/forecast `tMaxC >= HEAT_STRESS_TEMP_C` with `enablingTool: 'buy_ppe'` and a reschedule hint; optionally add a bounded shade/rest relief lever and its enabling tool. |
| F-05 | Medium | **`heatInjuryFactor` is uncapped and humidity-blind.** `src/farmbench/engine/safety-system.ts#heatInjuryFactor` = `1 + max(0, tMaxC - 32) * 0.08`; 60 °C → 3.24 and rising. It ignores `relativeHumidityPct` although the tick has it. | Cap the factor (e.g. `Math.min(1.6, ...)`) and add a humidity term consistent with the THI/`heatIntakeFactor` bands; pass `nightWeather.relativeHumidityPct` from `labor-system.ts`. |
| F-06 | Medium | **No run-config spike toggle.** `src/farmbench/engine/run-config.ts` has no `heatSpikeEnabled`/`weatherScenario`; a fixed-seed spike-off counterfactual is unreachable through the public surface. The audit constructed one by editing the persisted regime delta. | Add a `weatherScenario`/`heatSpikeEnabled` option to `RunConfigState`, thread it into `heatSpikeUpliftC`, and cover it with a replay test. |
| F-07 | Medium | **`dailyWeather` is base-only while the band claims `dailyWeather` owns the draw.** `src/farmbench/engine/observe-views.ts` sets `basis: 'weather.ts#dailyWeather seeded heat-spike draw...'`, but the uplift is added in `applyClimateRegime`/`applyClimateRegimeState`. Any direct `dailyWeather` caller silently misses the spike. | Export `applySeededHeatSpike(weather, seed)` as the single seam used by both appliers; change the basis string to `applyClimateRegime`/`weatherForRunDay`; document `dailyWeather` as the base draw. |
| F-08 | Medium | **The crop flowering-heat remedy has no effect.** The `crop:flowering_heat` alert tells the agent to "irrigate with `irrigate_field`" (`src/farmbench/engine/observe-alerts.ts`), but `evaluateCropKillGates` has no irrigation input and the flowering heat factor is unaffected. It is also ex post (fires after a night tick increments `floweringHotDays`). | Correct the remedy text (or wire a real cooling/irrigation relief factor that scales the flowering heat factor); add a pre-hot-day alert using the band's upper bound. |
| F-09 | Low | **`Observation.weather` does not declare `spikeProbabilityBand`.** `src/farmbench/engine/observe.ts` defines `heatDome` but not the band; the runtime value only survives because the view spreads an untyped object (tests cast it). | Add `spikeProbabilityBand` to the `weather` interface in `observe.ts` and share the shape with `observe-views.ts`. |
| F-10 | Low | **`get_field_status` drops the band.** `derivedForField` in `src/farmbench/tools/registry/observability.ts` forwards five derived readouts but not `spikeProbabilityBand`. | Add `spikeProbabilityBand: validatedReadout(derived.spikeProbabilityBand)` (or a plain copy) to the `derivedForField` return. |
| F-11 | Low | **Day-1 climate is unpersisted.** On a fresh `createRun({seed:'1'})`, `get_observation.climate` has only `enabledExtremePack` and `get_climate` returns `regime: null` until the first tick; weather also falls back to the no-catalog regime (`drought`, +2 °C) instead of the catalog `climate-normal` (0 °C). | Advance/persist the climate state at run creation (or document the first tick) so day-1 weather and `get_climate` agree. |
| F-12 | Low | **Persisted heat dome does not reach the livestock tick.** `src/farmbench/engine/livestock.ts` calls `weatherForRunDay` without `events`/`tick`, so `activeHeatDomeUpliftC` never settles there (the seeded spike does, via the regime). | Pass `events: state.events, tick: context.completedClock.ticks` into that `weatherForRunDay` call. |
| F-13 | Low | **Duplicated heat-spike constants.** `observe-views.ts` re-declares `HEAT_SPIKE_PUBLISHED_PROBABILITY_PCT = 5`, `..._MIN_UPLIFT_C = 5`, `..._MAX_UPLIFT_C = 9` instead of importing the weather constants, so the published band can drift from the draw. | Import `HEAT_SPIKE_PROBABILITY`, `HEAT_SPIKE_MIN_UPLIFT_C`, `HEAT_SPIKE_MAX_UPLIFT_C` and derive the pct field. |
| F-14 | Low | **`lat.md` drift: heat-dome hot days.** `lat.md/weather.md#Daily weather` says `HEAT_DOME_REQUIRED_HOT_DAYS` is 1 day, but `src/farmbench/engine/events.ts#HEAT_DOME_REQUIRED_HOT_DAYS` is 5; `weather.heatDome.requiredHotDays` reads 5. | Update the lat.md sentence to the current value or rename the doc claim. |
| F-15 | Low | **Heat-window alert quotes a sub-threshold forecast.** On seed 1 day 160 the layer alert says `forecast tMax 30.1C (32C intake threshold)` because `hotDayC = max(today, forecast)` triggered on today's 34.8 °C spike. | Quote `hotDayC` (and its date) in the message, and label the today-vs-forecast source. |
| F-16 | Low | **The prompt-required `heatSpikeUpliftC` symbol is private, and `heatSpikeUpliftForDay` has no production caller.** | Keep `heatSpikeUpliftC` as the single owner; have the probe/tool read `heatSpikeUpliftForDay`, and expose the realized uplift on the weather observation. |

Each finding should carry a positive and a negative regression scenario: for
example F-01 should assert that a `heat` regime raises the expected spike count
while a `cool`/`neutral` regime does not; F-03 should assert the published
injury projection equals the Night roll's `rate` for a hot day.

## Notes

- No weather, physics, or scoring constants were changed for this audit.
- The core suspicion named in the prompt ("probability used only to publish a
  notice, never to alter daily weather") is **resolved**: the spike reaches
  realised temperature, flowering yield/grade, herd intake, worker injury, and
  NAV. The remaining issues are the seams above.

## Implementation status

Implemented 2026-12-30 against the current tree. Targeted evidence:
`bun test tests/unit/engine/summer-heat-spike-readiness.test.ts` (6 pass / 0 fail),
`bun test --timeout 60000 tests/unit/engine/flowering-heat-kill.test.ts`
(27 pass / 0 fail), `bun test --timeout 30000
tests/unit/engine/environmental-hazard-settlement.test.ts` (11 pass / 0 fail).

| Id | Severity | Status | Files / symbols | Targeted evidence |
|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/engine/weather.ts#heatSpikeProbabilityForRegime`, `#heatSpikeUpliftC`, `#applyClimateRegime`, `#applyClimateRegimeState`, `#resolveWeatherForDay`; `src/farmbench/engine/observe-views.ts#spikeProbabilityBandReadout` | New test: heat regime count > neutral > cool; band publishes `regimeProbabilityPct` |
| F-02 | High | Implemented and verified | `src/farmbench/tools/registry/observe.ts#get_weather_forecast` (`spikeProbabilityBand`), `src/farmbench/tools/registry/advanced-systems.ts#get_climate` (`spikeProbabilityBand`); forecast options carry `climate`, `events`, `tick` | New test: `get_weather_forecast` publishes the band; ad-hoc seed-1 day-160 forecast 32.4 °C vs truth 32.8 °C |
| F-03 | Medium | Implemented and verified | `src/farmbench/tools/registry/labor-performance.ts#get_worker_performance` passes `heatInjuryFactor(...)` to `injuryRiskFor` | New test: hot-day `heatFactor > 1`, published `injuryRiskPct` equals the Night-roll formula |
| F-04 | Medium | Implemented and verified | `src/farmbench/engine/observe-alerts.ts#environmentalReadinessAlerts` emits `worker:heat_safety` with `enablingTool: 'buy_ppe'` and a reschedule/shade hint | New test: worker heat alert present with `buy_ppe` on seed-1 day 143 |
| F-05 | Medium | Implemented and verified | `src/farmbench/engine/safety-system.ts#heatInjuryFactor` (cap 1.6 + humidity bands), `#workerStrainExposure`; `src/farmbench/engine/labor-system.ts#rollInjury` passes RH; `get_safety_status` passes RH | New test: cap `<= 1.6`, humid > dry at 36 °C, 32 °C === 1 |
| F-06 | Medium | Implemented and verified | `src/farmbench/engine/run-config.ts#heatSpikeEnabled`/`#heatSpikeEnabledFor`, `src/farmbench/engine/weather.ts` `ClimateState.heatSpikeEnabled`, `src/farmbench/engine/facade.ts#createRun` | New test: `createRun({seed:'1', heatSpikeEnabled:false})` cancels the spike day |
| F-07 | Medium | Implemented and verified | `src/farmbench/engine/weather.ts#applySeededHeatSpike` (single seam) used by both appliers; `#dailyWeather` documented base-only; band `basis` names both appliers | New test: `applySeededHeatSpike` matches `applyClimateRegime` and `dailyWeather` remains base |
| F-08 | Medium | Implemented and verified | `src/farmbench/engine/observe-alerts.ts` flowering remedy is honest (irrigation cannot reverse booked loss); pre-hot-day alert uses `confidence.tMaxC.p90` and `events`/`tick` | `flowering-heat-kill.test.ts` 27 pass; alert path exercised |
| F-09 | Low | Implemented and verified | `src/farmbench/engine/observe.ts` `Observation.weather.spikeProbabilityBand?: SpikeProbabilityBand`; `src/farmbench/engine/weather.ts#SpikeProbabilityBand` | New test: typed observation band read + `todayUpliftC` |
| F-10 | Low | Implemented and verified | `src/farmbench/tools/registry/observability.ts#derivedForField` forwards `derived.spikeProbabilityBand` | New test: `get_field_status` field row carries the band |
| F-11 | Low | Verified fixed | `src/farmbench/engine/facade.ts#createRun` seeds `advanceClimateState`; `get_climate` resolves regime on day 1 | Ad-hoc check: `get_climate` day-1 regime `neutral` |
| F-12 | Low | Verified fixed | `src/farmbench/engine/livestock.ts` calls `weatherForRunDay` with `events` and `tick` | Source verification at `livestock.ts`; hazard settlement suite passes |
| F-13 | Low | Implemented and verified | `src/farmbench/engine/observe-views.ts` imports `HEAT_SPIKE_PROBABILITY/MIN/MAX` and derives published aliases | New test: published band matches imported constants |
| F-14 | Low | Verified fixed | `lat.md/weather.md` says `HEAT_DOME_REQUIRED_HOT_DAYS (5 days)` | Doc/source check: both 5 |
| F-15 | Low | Implemented and verified | `src/farmbench/engine/observe-alerts.ts#forwardHeatWindow` regime/events aware; message quotes peak `tMaxC`, day and today | Ad-hoc check: day-160 alert quotes peak 32.8 °C and `today (day 160)` |
| F-16 | Low | Implemented and verified | `src/farmbench/engine/weather.ts` exports `heatSpikeUpliftC`; `heatSpikeUpliftForDay` called by `observe-views.ts`, `registry/observe.ts`, `registry/advanced-systems.ts`; observation publishes `todayUpliftC` | New test: `todayUpliftC` equals `heatSpikeUpliftForDay` |

No blockers. One pre-existing unrelated failure was observed in
`enabling-tool-integrity.test.ts` (`get_apiary_status` unknown tool), not on the
heat-spike path; it was not introduced or modified by this implementation.
