# Findings and fixes — forecast intervals and skill scoring

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher/CLI probe that produced the observed result. Probe outputs are summarized in [README.md](README.md).

---

<a id="f1-critical"></a>
## F1 — Critical: price forecasts promised by the docs cannot be submitted or scored

**File/symbol:** `src/farmbench/engine/info-state.ts#ForecastVariable:128-132` is the closed union `'tMaxC' | 'tMinC' | 'precipMm' | 'rainProbability'`; `src/farmbench/engine/marketing-plan.ts#createForecastSubmission:201-254` validates only those; `#forecastCalibrationReport:282-368` resolves actuals only from `dailyWeather(seed, submission.targetDay)` at line 294. `src/farmbench/tools/registry/info-economy.ts#parseForecastVariable:222-238` rejects every price spelling. The promise is `lat.md/marketing-channels.md#Marketing plans:29`: "`createForecastSubmission` captures price forecasts for later error analysis."

**Live-caller chain:** `submit_forecast` (`info-economy.ts:1008`) → `parseForecastVariable:222` (rejects price) → `createForecastSubmission:201` → `infoNetwork.forecastSubmissions` (`info-state.ts:151`) → `get_forecast_calibration:1113` → `forecastCalibrationReport:282` → `dailyWeather`. No branch in that chain contains a price variable or a market-price actual.

**`--seed 1` probe:** `submit_forecast` with `variable:'price'`, `'priceCents'`, `'cornPriceCentsPerBu'` each returned `ok:false, code:'VALIDATION_ERROR'`; `variable:'tMaxC'` returned `ok:true`. `grep` for `priceForecast|forecastPrice|price forecast` in `src/farmbench` is empty; `src/farmbench/runner/lifecycle-drivers.ts:116-120` documents `oracle_partial` as "no forecast-access hook". At settlement the calibration report contained only `tMaxC` rows.

**Impact:** the headline promise of `marketing-channels.md#Marketing plans` — price-forecast error analysis — is unimplementable through the public tool surface. An agent cannot record, verify, or be scored on a price call.

**Fix:** (1) add a price variable (e.g. `'priceCentsPerBu'`) to `ForecastVariable` and a `cropId` to `ForecastSubmission` (`info-state.ts:128-142`); (2) add price aliases to `parseForecastVariable` and price-range validation to `createForecastSubmission`; (3) in `forecastCalibrationReport`, resolve the actual from the seeded market path (`src/farmbench/engine/markets.ts#stepMarketPrices`) for the submission's crop/target day and emit price rows in `ForecastErrorRecord`/`ForecastCalibrationReport`; (4) add a `--seed 1` test that a price submission appears in `get_forecast_calibration.errors`. If price forecasting is out of scope, delete the promise from `lat.md/marketing-channels.md#Marketing plans` instead.

---

<a id="f2-high"></a>
## F2 — High: `submit_forecast` scores with a hardcoded seed, contradicting every other report

**File/symbol:** `src/farmbench/tools/registry/info-economy.ts#submit_forecast:1008` invokes `forecastCalibrationReport(submissions, state.clock, 'farmbench')` at line 1100. Contrast `#get_forecast_calibration:1113` (line 1120 uses `context?.seed`) and `src/farmbench/tools/registry/info-value.ts:76-77,107-111`.

**Live-caller chain:** `dispatcher.ts#invokeToolCore:1308-1318` passes `seed: session.run.seed` in the tool context; `get_forecast_calibration` and `get_value_of_information` consume it; `submit_forecast` ignores it. All three call `marketing-plan.ts#forecastCalibrationReport:282` → `dailyWeather(seed, day)`.

**`--seed 1` probe:** submission `tMaxC=60` for day 1 returned `calibration.errors[0].actual = 10.2, absoluteError = 49.8`; `get_forecast_calibration` and `get_value_of_information` for the same submission returned `actual = 9.6, absoluteError = 50.4`. Direct helper contrast at day 1: seed `'1'` → 9.6, seed `'farmbench'` → 10.2.

**Impact:** the agent's immediate self-score is computed against a different weather world than the run it is playing; skill is not a single source of truth and the published metric can be wrong for every non-`'farmbench'` seed.

**Fix:** change the handler to `(state, args, context)`, pass `context?.seed ?? 'farmbench'` at line 1100, and centralize the default in one shared helper used by all three callers. Add a regression test asserting submit-time and report-time actuals are identical under `--seed 1`.

---

<a id="f3-high"></a>
## F3 — High: a paid weather station inverts sub-zero temperature intervals

**File/symbol:** `src/farmbench/tools/registry/observe.ts#get_weather_forecast:412` tightens intervals at lines 462–484: `p10: Math.max(0, interval.p50 - half)` while `p90` keeps its original value. The underlying `src/farmbench/engine/weather.ts#forecastInterval:1214-1227` correctly permits negative bounds for temperature.

**Live-caller chain:** `get_weather_forecast` → `forecastWeatherWithConfidence` (`observe.ts:455` → `weather.ts:493`) → `weatherSensorMultiplier` (`observe.ts:448-451`, from `infoNetwork.sensors`) → `tighten` (462–484) → agent-visible `WeatherForecast.confidence`.

**`--seed 1` probe:** after `buy_sensor {sensorId:'farm_weather_station'}` (`ok:true`) and 29 × `advance_one_day`, `get_weather_forecast {days:7}` at day 30 returned target day 31 `tMin` point **−3.7**, `p10 = 0`, `p90 = −3.15` — `p10 > p90`. Two of seven rows were clamped. The raw helper at day 30, h1 returned the valid `{p10:-2.9, p50:-1.8, p90:-0.7}`, proving the corruption is introduced by the tool layer.

**Impact:** the fidelity upgrade an agent pays for makes cold-weather planning intervals nonsensical exactly during the frost-sensitive season; the agent can be misled into wrong plant/protect decisions.

**Fix:** make tightening domain-aware (no zero floor for temperature; keep floors for `precipMm`, `et0Mm`, `windMs`, `relativeHumidityPct`) and assert `p10 <= p50 <= p90` after tightening; raise a `VALIDATION_ERROR` rather than returning an inverted band. Add a `--seed 1` regression test for a sub-zero day with an installed station.

---

<a id="f4-medium"></a>
## F4 — Medium: `record_marketing_plan`'s provider schema omits the required `crops` array

**File/symbol:** `src/farmbench/tools/registry/info-economy.ts#record_marketing_plan:922-928` handler reads `input['crops'] ?? input['targets']` in `#parseMarketingPlanCrops:168-175`; the tool declares no hand-written `inputSchema`. `src/farmbench/tools/registry.ts#fallbackInputSchema:234-247` / `#exportToolSchemas:562-620` therefore publish a closed schema whose properties lack both `crops` and `targets`; `src/farmbench/runner/tool-validation.ts#validateToolArgs:57-60` validates against the permissive `validationInputSchema` instead.

**Live-caller chain:** provider tool schema → Ajv validation of agent args → dispatcher `invokeTool` → `validateToolArgs(tool,args)` (permissive) → `record_marketing_plan.invoke` → `parseMarketingPlanCrops` (requires `crops`).

**`--seed 1` probe:** declared schema `additionalProperties:false`, `hasCrops:false`, `hasTargets:false`, `hasStrategy:true`; Ajv rejected `{strategy:'mixed',crops:[…]}` with `must NOT have additional properties: crops`, while `validateToolArgs` returned `ok:true` and `invokeTool` returned `ok:true` with `revision:1`.

**Impact:** a native tool-caller that trusts `exportToolSchemas()` cannot construct a valid marketing-plan call; only callers that bypass the published schema (as the probe did) can use the feature.

**Fix:** add `crops`/`targets` as an array of `{cropId, plannedAcres, plannedSalePct, contractSharePct, targetPriceCentsPerUnit}` to `src/farmbench/tools/input-schema-fallbacks.json` for `record_marketing_plan` and `set_marketing_plan`, or declare a hand-written `inputSchema` in `info-economy.ts`; then align `validationInputSchema` with `inputSchema` so declared and enforced contracts cannot diverge. Add a test that `exportToolSchemas()` accepts the args `invokeTool` accepts.

---

<a id="f5-medium"></a>
## F5 — Medium: confidence bands are published but never calibrated

**File/symbol:** `src/farmbench/engine/weather.ts#ForecastInterval:97-101` and `#forecastWeatherWithConfidence:493-523` produce p10/p50/p90 from a fixed `CENTRAL_80_Z` and arbitrary sd scales (5 °C, 20 mm, 30 %RH) at lines 500–502. `src/farmbench/engine/marketing-plan.ts#ForecastErrorRecord:256-267` and `#ForecastCalibrationReport:270-279` contain no band or coverage fields. `grep` for `.p10`/`p10:` in `src/farmbench` finds only the producers and `observe.ts:469` — no scorer.

**Live-caller chain:** `forecastWeatherWithConfidence` → `get_weather_forecast` → agent; separately `submit_forecast` → `ForecastSubmission` (point only) → `forecastCalibrationReport`. The two chains never meet: an agent can submit the p50 but cannot submit or score p10/p90.

**`--seed 1` probe:** `tMaxC` half-widths narrowed 0.3 → 1.1 → 2.6 → 5.7 across horizons 0,1,3,7, and the day-200 actual lay inside all four bands — but no code records that coverage. After a full year the report contained `verified:2` point rows and zero interval rows.

**Impact:** "intervals and confidence so agents can plan under uncertainty" is a display contract only; an agent cannot tell whether its bands are trustworthy or whether paying for narrower bands improved reliability.

**Fix:** extend `ForecastErrorRecord` with the predicted `p10`/`p90` and `horizonDays`; add coverage rates and mean width to `ForecastCalibrationReport`; add a `ForecastIntervalSubmission` path (or have `get_weather_forecast` stamp bands onto submissions) so bands are settled alongside points; add a regression test that a deliberately too-narrow band fails a coverage check.

---

<a id="f6-medium"></a>
## F6 — Medium: submitted forecasts have no decision effect anywhere in the loop

**File/symbol:** `src/farmbench/engine/info-state.ts#ForecastSubmission:135-142` / `#InfoEconomyExtension.forecastSubmissions:151`; writer `info-economy.ts#submit_forecast:1084-1095`; readers limited to `:1125` and `src/farmbench/tools/registry/info-value.ts:108`. `src/farmbench/runner/lifecycle-drivers.ts:116-120` documents `oracle_partial` as reusing the survivalist script with no forecast hook.

**Live-caller chain:** `submit_forecast` → state seams → calibration reads only. `grep` for `forecastSubmissions|.forecasts` confirms no scheduler, crop, market, or settlement consumer; `src/farmbench/engine/marketing-plan.ts#evaluateMarketingPlan:126` grades plans from planted acres and strategy, never from forecasts.

**`--seed 1` probe:** two submissions survived a 365-day year (`verified:2`) while NAV changed by −1,760,307 cents from ordinary settlement; no work order, contract, or plan revision referenced a forecast id.

**Impact:** a skillful forecast cannot earn value, so "forecast skill" is a cosmetic self-report from the agent's perspective. The docs should either say so or the loop needs a real consumer.

**Fix:** either relabel the channel advisory in `lat.md/marketing-channels.md#Marketing plans` and `lat.md/weather.md#Forecasts`, or add a `set_forecast_policy` tool that binds a submitted forecast id to a scheduler/marketing action through the existing mutation path and surfaces the trigger in the result; give `oracle_partial` a forecast-enabled variant and compare NAV against its baseline under the same seed.

---

<a id="f7-low"></a>
## F7 — Low: orientation exposes no forecast view or pending-submission count

**File/symbol:** `src/farmbench/engine/observe.ts#Observation:444-612` and `#buildObservation:667` have no forecast, calibration, or marketing field; `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` has no forecast-status tool.

**`--seed 1` probe:** `get_observation` returned 31 keys and `OBS_MENTIONS = {forecast:false, calibration:false, marketing:false, submit_forecast:false}`. The ten forecast/marketing tools were found only by enumerating `providerVisibleTools()`, not from the observation.

**Impact:** a text-only agent that plans from `Observation` has no cue that forecast intervals or submissions exist, and cannot see pending verifications without an extra tool call.

**Fix:** add a `forecast` view to `buildObservation` with accepted variables, the current 7-day interval summary, pending/verified submission counts, and the enabling tool names; optionally add a read-only `get_forecast_status` tool in `observabilityToolEntries`.

---

<a id="f8-low"></a>
## F8 — Low: `ForecastInterval` has no variable or unit identity

**File/symbol:** `src/farmbench/engine/weather.ts#ForecastInterval:97-101` contains only `p10, p50, p90`; variable identity lives only in the parent key of `#WeatherForecast:104-115`. `src/farmbench/engine/info-state.ts#ForecastSubmission:135-142` uses a different, four-value vocabulary.

**`--seed 1` probe:** `intervalKeys:['p10','p50','p90']` at every horizon, while `ForecastErrorRecord.variable` comes from a separate union. A bare interval cannot identify its variable or unit.

**Impact:** interval helpers cannot validate units or ordering generically, and the tool-layer `tighten` in F3 rebuilt the shape without a domain-aware guard.

**Fix:** add `variable` and `unit` to `ForecastInterval` (or use a tagged union shared with `ForecastVariable`) and add a single `validateInterval` helper called by `forecastInterval` and the tool tightening path.

---

<a id="f9-low"></a>
## F9 — Low: `set_marketing_plan` is a duplicate registration of `record_marketing_plan`

**File/symbol:** `src/farmbench/tools/registry/info-value.ts:54-63` spreads `implementedTool('record_marketing_plan')` and only renames it to `set_marketing_plan`; both appear in `providerVisibleTools()`.

**`--seed 1` probe:** `DUPLICATE_ALIAS = {recordHandlerSameAsSet:true, bothVisible:true}`. Both names are provider-visible and share one handler, so the registry's "every tool registered once" contract in `lat.md/tool-domains.md#Registry groups:5` is only nominally true.

**Impact:** two declarations for one behavior double the schema surface and make it ambiguous which name owns future fixes (including the F4 schema fix).

**Fix:** delete the alias and keep `record_marketing_plan`, or give the alias its own declared schema and document it as a compatibility shim; update `lat.md/tool-catalog.md#Info, compliance, and systems` accordingly.

---

<a id="f10-low"></a>
## F10 — Low: sensor fidelity never tightens the humidity interval

**File/symbol:** `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence:516-520` produces `relativeHumidityPct`, and `src/farmbench/tools/registry/observe.ts#get_weather_forecast:476-483` tightens only `tMinC, tMaxC, precipMm, et0Mm, solarMj, windMs`.

**`--seed 1` probe:** `GET_WEATHER_FORECAST.firstConfidenceKeys` includes `relativeHumidityPct`, but the installed-station run's tightening map did not include it, so the paid fidelity upgrade leaves that band unchanged.

**Impact:** a documented benefit of the weather station (tighter observation) is incomplete for one of the seven advertised variables.

**Fix:** add `relativeHumidityPct: tighten(forecast.confidence.relativeHumidityPct)` to the map at `observe.ts:476-483` and assert all seven confidence keys are transformed when `sensorMultiplier < 1`.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | Price forecasts promised by `marketing-channels.md#Marketing plans` cannot be submitted or scored |
| F2 | High | `submit_forecast` hardcodes seed `'farmbench'`; submit actual 10.2 vs report actual 9.6 under `--seed 1` |
| F3 | High | Weather station clamps sub-zero `tMinC` p10 to 0, leaving `p90` negative (inverted interval) |
| F4 | Medium | `record_marketing_plan` declared schema omits required `crops`; Ajv rejects what dispatch accepts |
| F5 | Medium | p10/p90 bands are published but never scored for coverage |
| F6 | Medium | Forecasts are stored and displayed but change no work order, plan grade, or settlement |
| F7 | Low | Observation has no forecast/calibration view or pending-submission count |
| F8 | Low | `ForecastInterval` carries bounds but no variable/unit identity |
| F9 | Low | `set_marketing_plan` duplicates `record_marketing_plan`'s handler |
| F10 | Low | Sensor tightening omits `relativeHumidityPct` |
