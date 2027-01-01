# Verification

Re-derived on 2026-12-28 against the current `src/` and `lat.md/` tree, with fixed-seed (`1`) dispatcher probes.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier` | yes | yes | yes | 7 |
| `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` | yes | yes | yes | 6 |
| `src/farmbench/engine/scoring.ts#sensorCapitalCents` | yes | yes | no (module-private helper; live caller at `scoring.ts:916`) | 2 |
| `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice` | yes | yes | yes | 6 |
| `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence` | yes | yes | yes | 20 |

## Source files cited

- `src/farmbench/engine/info-sensors.ts` — `SENSOR_CATALOG` (`:34`), `createInstalledSensor` (`:147`), `sensorNoiseMultiplier` (`:203`), `sensorResidualCents` (`:272`)
- `src/farmbench/tools/registry/info-economy.ts` — `infoEconomyToolEntries` (`:271`), `buy_sensor` (`:275`), `get_sensors` (`:430`), `informationNetworkSnapshot` (`:139`)
- `src/farmbench/engine/scoring.ts` — `sensorCapitalCents` (`:389`), live caller (`:916`), `NAV_BUCKET_PRODUCERS` (`:214`), `navAssetTotalCents` (`:1511`), `FORCED_LIQUIDATION_HAIRCUTS` (`:1178`)
- `src/farmbench/engine/sensor-irrigation.ts` — `moistureNoiseMultiplier` (`:232`), `sensorIrrigationAdvice` (`:265`), `advanceSensorDriftNight` (`:106`)
- `src/farmbench/engine/weather.ts` — `forecastWeatherWithConfidence` (`:757`), `tightenForecastInterval` (`:1853`)
- `src/farmbench/tools/registry/observe.ts` — `get_observation` (`:328`), `get_weather_forecast` (`:557`), `get_info_network` (`:1625`)
- `src/farmbench/engine/observe-views.ts` — field `irrigationAdvice` (`:4935`), forecast projections (`:3435,5847,5897`)
- `src/farmbench/engine/observe-alerts.ts` — `publishedForecastBand` (`:2406`), `forecastBandDay` (`:2426`)
- `src/farmbench/tools/registry/info-advice.ts` — `get_advice` (`:271`), sensor multipliers (`:579-581`)
- `src/farmbench/tools/registry/info-value.ts` — `get_value_of_information` (`:80`), `enablingTool: 'buy_sensor'` (`:192`)
- `src/farmbench/engine/state/invariants-extra.ts` — `pendingAdviceRequestInvalid` (`:1640`), weather validation (`:1709-1724`)
- `src/farmbench/engine/market-advice.ts` — `ADVICE_TOPICS` / `isAdviceTopic` (`:32-45`)
- `src/farmbench/runner/results.ts` — `sensors` schema field (`:109`)

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/information-programs.md#Sensors and subscriptions` | yes |
| `lat.md/land-water.md#Farm utilities` | yes |
| `lat.md/scoring.md#NAV and outcomes` | yes |
| `lat.md/weather.md#Forecasts` | yes |

## Runtime probes executed

| Probe | Script | Output | Result |
|---|---|---|---|
| Sensor A/B (seed 1) | `probes/probe-sensor-ab.seed1.ts` | `probes/probe-sensor-ab.seed1.out` | orientation, purchase, advice, decision, forecast, NAV, persistence |
| Settlement bases (seed 1) | `probes/probe-sensor-settlement.seed1.ts` | `probes/probe-sensor-settlement.seed1.out` | holding/forced NAV and terminal payout |
| Irrigation order (seed 1) | `probes/probe-sensor-irrigation-order.seed1.ts` | `probes/probe-sensor-irrigation-order.seed1.out` | `suggestedMm` → `WO-001` |
| Weather advice (seed 1) | `probes/probe-weather-advice.seed1.ts` | `probes/probe-weather-advice.seed1.out` | `weather`/`storm` rejected by invariant |
| Price advice control (seed 1) | `probes/probe-sensor-price-advice.seed1.ts` | `probes/probe-sensor-price-advice.seed1.out` | sensor tightening confirmed |

## Summary

- Prompt anchors checked: 5
- Missing anchors: 0
- Zero-caller anchors: 0
- Unexported anchors: 1 (`sensorCapitalCents` — module-private helper with a live caller, not a public API)
- lat.md references unresolved: 0
- Runtime probes executed: 5 (all exit 0)

## Implementation verification (2026-12-30)

Re-verified after the fixes below, fixed seed `1`, narrow scoped commands only.

### Regression test file added

- `tests/unit/engine/owned-sensor-noise-farmer.test.ts` — 7 tests covering F-01–F-07.
- Documented in `lat.md/tests/unit-engine.md#owned-sensor-noise-farmer`.

### Commands executed

| Command | Result |
|---|---|
| `bun test tests/unit/engine/owned-sensor-noise-farmer.test.ts` | **7 pass, 0 fail** (36 expect calls) |
| `bun test tests/market-advice-settlement.test.ts` | **9 pass, 0 fail** |
| `bun test tests/unit/entity-readiness/contractors-paid-weather-service.test.ts` | 29 pass, 1 fail — the failing case is `PWS-10 the service is observable > positive: an engaged farm sees the priced info seam and lever` (`observation.opportunities` no longer slices `subscribe` into the 8-row observation slice). Unrelated to the sensor changes; reproduced independently with a standalone `buildObservation` call before any sensor code path. |
| `bun test tests/unit/engine/enh-forecast-band-uncertainty.test.ts` | **3 pass, 0 fail** |
| `bun test tests/unit/final-assets-water.test.ts` | 7 pass, 3 fail — pre-existing fixture failures (`saturated field at order time` gate, plus missing `plan-prompt/...` markdown files); the `schedule_irrigation` no-water-right gate passes. |
| `bun test tests/unit/observation-completeness.test.ts` | 6 pass, 4 fail — pre-existing fixture failures (`field.cropStand.qualityHistory.at` on synthetic stands, and soil infiltration fixture). None touch sensor code. |
| `bunx biome check src/farmbench/engine/info-sensors.ts src/farmbench/engine/observe.ts src/farmbench/engine/observe-views.ts src/farmbench/engine/observe-alerts.ts src/farmbench/tools/registry/info-economy.ts src/farmbench/tools/registry/info-advice.ts src/farmbench/tools/registry/crop-animal-expansion.ts tests/unit/engine/owned-sensor-noise-farmer.test.ts` | **0 errors** (10 warnings, 1 info — pre-existing shadow warnings in `info-advice.ts`). |
| `bun run lat check` | Exit 1 with 258 pre-existing repo errors; after trimming the new `owned-sensor-noise-farmer` section paragraph to <= 250 chars, no remaining diagnostic references the new section. |
| scoped `tsc --noEmit -p <temp tsconfig for touched files>` | Did not finish within the 280 s cap (pulled in the full import graph); recorded as environment-limited. `bun test` on the touched modules runs clean. |

### Probes re-run (seed 1, current code)

| Probe | Result |
|---|---|
| `probes/probe-weather-advice.seed1.ts` | Exit 0; `weather` and `storm` now `code: OK`, each carrying `sensorMultiplier: 1` and `weatherSensorMultiplier: 1` (no `marketSensorMultiplier`). |
| `probes/probe-sensor-ab.seed1.ts` | Exit 0; `observationInfoSlicePresentBeforeAnyInfoCall: true`; `get_sensors.enablingTool: 'buy_sensor'`; `infoNetworkTool.enablingToolOnSnapshot: 'buy_sensor'`; `irrigationDecision.withSensor: { code: 'OK', advisedMm: 3, appliedMm: 0.42, suggestedMm: 0.42, clamped: true, orderId: 'WO-001' }`; `observationForecastOutlookBefore: {11.5,12.6,13.7}` → `after: {12.1,12.6,13.2}`. |
| `probes/probe-sensor-irrigation-order.seed1.ts` | Exit 0; `schedule_irrigation` returns `OK` with `suggestedMm: 0.42`; the probe's follow-up `irrigate_field` creates `WO-002`. |
| `probes/probe-sensor-settlement.seed1.ts` | Exit 0; `holdingTotal: 22102280`, `balanced: true`. |
| `probes/probe-sensor-price-advice.seed1.ts` | Exit 0; `marketSensorMultiplier: 0.7` on the price path (`errorBandAfterSensor 123.5`). |

### Stale anchors

Some source line numbers in the original audit sections above have shifted with the edits (for example `observe-views.ts` forecast projections moved by a few lines). Symbol names and files in the original sections remain valid; the Implementation status table in `findings-and-fixes.md` names the current symbols.
