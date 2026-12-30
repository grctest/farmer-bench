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
