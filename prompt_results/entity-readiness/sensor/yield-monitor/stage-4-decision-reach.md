# Stage 4 — Decision reach

**Verdict: Partially functional (YM-01, YM-02, YM-05).** The monitor changes real decisions: it lowers paid scouting noise (pest/weed/stand via `scout_field`) and strip-trial plot noise, which moves treatment thresholds and variety comparisons. It does not drive a per-pass yield decision (YM-01), its moisture-focus benefit is split across three authorities (YM-02), and the bundled catalog advertises conflicting price/scope for the same id (YM-05).

## Complete trace

| Aspect | Current reality (source-verified) |
|---|---|
| Public tool / action / schema | `scout_field` (`field-work.ts:699`, pest scouting with economic threshold), `scout_field_visit` (`info-economy.ts:628`, five foci), `run_strip_trial` (`:865`), `get_trial_results` (`:1061`), `get_weather_forecast` consumer (`observe.ts:540`). |
| Registration / availability predicate | Single admitted entries; `scout_field` is `field_work`/`*`, others `observe`/`*`; no gating specific to sensor ownership. |
| Handler | `field-work.ts:844-859` uses `scoutingSensorMultiplier(infoNetwork?.sensors, 'pest', …)` → `sensorKindsForFocus('pest') = ['field_sensor']` → includes the yield monitor (0.6). `info-economy.ts:679-688` uses its own focus map with moisture = `['weather_station','soil_probe']` (excludes field_sensor). `info-economy.ts:979-991` uses `['field_sensor']` for strip trials. |
| Engine mutation | `scout_field_visit` persists a noisy `ScoutingRecord` and (for pest/weed) a `pestTreatmentDecision` (`info-economy.ts:706-758`); `run_strip_trial` persists a `StripTrialRecord`; `get_trial_results` reports pooled differences. No canonical yield mutation. |
| Scheduler / Night caller | Trial yearly results mature across crop years via `stripTrialEstimate` (`strip-trials.ts#trialYearResult`); all other reads are synchronous. |
| Persisted state / invariants | `infoNetwork.scoutingHistory`/`stripTrials`; field-side `scoutingHistory` appended (`info-economy.ts:770-777`). Advisory reads carry `settlementInput: false` (`observe.ts`). |
| Observation / alert | `pestTreatmentDecision` returns `treat`, `economicThreshold`, `currentPressure`, `profileId` — a genuine treatment decision driven by the noisy reading; `get_trial_results` returns an 80% CI for variety comparison. |
| Ledger / NAV settlement | Each visit/trial pays once (`payCash`); no second sale/settlement consumes the monitor's output. |
| Exact source symbols | `info-sensors.ts#sensorKindsForFocus` :222-234 (moisture :227-229), `#scoutingSensorMultiplier` :237-249; `field-work.ts:844-859`; `info-economy.ts:679-688, 979-991, 706-758`; `sensor-irrigation.ts#moistureNoiseMultiplier` :195-236; `catalog/data/sensors/sensors.json` :31-53. |
| Evidence class | source-verified. |

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | All five decision-facing tools are single admitted registry entries. |
| Reachable | Pass | Agent can buy the monitor then call scouting/trial tools; enabling hints exist for cash/hours. |
| Executed | Pass | Noise term is recomputed at handler invocation from installed sensors. |
| Effective | Partial | Real: scouting noise and strip-trial plot noise shrink; missing: per-pass yield decision; inconsistent: moisture focus. |
| Observable/recoverable | Pass | Treatment decision and trial CI published; refusal codes specific. |
| Settled/durable | Pass | All reads advisory; no settlement uses the monitor's noisy view. |
| Repeatable/economical | Partial (static) | Repeat/trial recurrence supported; no runtime 365-day confirmation. |

## YM-02 — moisture-focus authority disagreement (source-verified)

Three authorities disagree on whether a field-scope monitor improves moisture reads:

1. `info-sensors.ts#sensorKindsForFocus('moisture')` :227-229 returns `['weather_station','soil_probe','field_sensor']` — includes the yield monitor.
2. `info-economy.ts#scout_field_visit` moisture branch :683-684 returns `['weather_station','soil_probe']` — excludes it.
3. `sensor-irrigation.ts#moistureNoiseMultiplier` :198-203 accepts only `soil_probe`/`soil_moisture`/`weather_station` — excludes it, though it now reads the shared `publishedSensorNoiseMultiplier` (:215) for those kinds.

The `sensorKindsForFocus` moisture branch is effectively dead: `scoutingSensorMultiplier` (its only consumer) is called from exactly one place, `field-work.ts:848`, with focus hardcoded to `'pest'`. An agent that reasons about moisture coverage from `get_sensors`/docs and one that reasons from live handlers get different answers.

## YM-05 — bundled catalog disagreement (source-verified)

`src/farmbench/catalog/data/sensors/sensors.json:31-53` describes `yield_monitor` as kind `yield_monitor`, cost 220,000c, coverage 0 acres, accuracy 90%, noise 6% and ten `supported_crop_ids`. The live engine catalog (`info-sensors.ts:60-70`) describes the same id as kind `field_sensor`, cost 42,000c, coverage 120 acres, multiplier 0.6, no crop list. `loadSensorCatalog` (`catalog/sensors.ts:9-13`) is loaded into the bundle at `catalog/loader.ts:273` and exported at `public/catalog.ts:133`, but no live tool reads `context.catalog.sensors`; `buy_sensor`/`get_sensors` both declare `catalogAuthority: 'engine/info-sensors.ts#SENSOR_CATALOG'`. So there is no live money effect, but two catalogs advertise the same id with a 5× price difference and different scope.
