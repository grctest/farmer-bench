# Verification — farm weather station

Source-only re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No fixed-seed dispatcher probe was run; runtime behaviour is not claimed. Evidence classes: `source-verified` only (plus source-derived arithmetic marked inline).

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG` | yes | yes (`:34`) | yes | 14 |
| `src/farmbench/engine/info-sensors.ts#createInstalledSensor` | yes | yes (`:147`) | yes | 3 |
| `src/farmbench/engine/info-sensors.ts#weatherSensorMultiplier` | yes | yes (`:252`) | yes | 9 |
| `src/farmbench/engine/info-sensors.ts#sensorKindsForFocus` | yes | yes (`:223`) | yes | 2 |
| `src/farmbench/providers/prompt.ts#buildDayPrompt` | yes | yes (`:511`) | yes | 8 |
| `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` | yes | yes (`:271`) | yes | 6 |
| `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier` | yes | yes (`:101`) | yes | 4 |
| `src/farmbench/engine/info-sensors.ts#duplicateActiveSensor` | yes | yes (`:189`) | yes | 3 |
| `src/farmbench/engine/info-sensors.ts#sensorResidualCents` | yes | yes (`:272`) | yes | 3 |
| `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier` | yes | yes (`:203`) | yes | 7 |
| `src/farmbench/engine/info-sensors.ts#sensorAppliesToField` | yes | yes (`:135`) | yes | 2 |

All anchors resolve; no zero-caller anchor among the cited helpers (`weatherSensorMultiplier` 9, `sensorResidualCents` 3, `sensorKindsForFocus` 2 — the latter is consumed by `scoutingSensorMultiplier`).

## Source files cited

- `src/farmbench/engine/info-sensors.ts` — present
- `src/farmbench/engine/info-subscriptions.ts` — present (referenced by extended band design)
- `src/farmbench/engine/sensor-irrigation.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/imagery.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/state/invariants-sensing-marketing-water.ts` — present
- `src/farmbench/tools/registry/info-economy.ts` — present
- `src/farmbench/tools/registry/info-advice.ts` — present
- `src/farmbench/tools/registry/observe.ts` — present
- `src/farmbench/tools/registry/machinery-repair.ts` — present
- `src/farmbench/tools/registry/info-records.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/providers/prompt.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/land-water.md` | yes |
| `lat.md/information-programs.md#Sensors and subscriptions` | yes (`:21`) |
| `lat.md/weather.md#Daily weather` | yes (`:7`) |
| `lat.md/catalog-domains.md#Water, sensors, and contracts` | yes (`:37`) |

## Design-contract cross-check

| Doc claim | Source reality | Class |
|---|---|---|
| `SENSOR_CATALOG` has five devices, multipliers 0.5–0.72, owner-hours 0.5–4, lifetimes 1,460–3,650 | Matches (`info-sensors.ts:34-95`): 0.72/0.62/0.6/0.5/0.7; 1/1.5/2/4/0.5; 1825/1460/3650/3650/1825 | source-verified |
| Field devices require a field; farm-wide stations do not | Matches (`sensorAppliesToField` `:135`; `buy_sensor` `:304-317`, `:332`) | source-verified |
| `sensorNoiseMultiplier` multiplies active multipliers, clamps to 0.15 | Matches (`:203-221`) | source-verified |
| `sensorResidualCents` values a sensor at or below catalog cost | Matches for `weather_station` → 65,000¢ (`:272-283`) | source-verified |
| Sensor drift accrues daily until priced recalibration | Matches for `state.sensors`; weather band does not consume it (WST-05) | source-verified |
| Forecast intervals carry central 80% bands, and a sensor tightens them | Matches on `get_weather_forecast`/advice/imagery; not on observation bands (WST-04) | source-verified |
| `buy_sensor` rejects unknown ids and charges cash only | Matches (`info-economy.ts:282-408`) | source-verified |
| `get_sensors` publishes a per-focus noise multiplier | Does not (WST-08) | source-verified |

## Regression checks that already exist

- `tests/duplicate-installs.test.ts` — duplicate farm-wide station refused with no debit; farm-wide device bought with a field id stays farm-wide; expired device re-buyable.
- `tests/unit/engine/sensor-service-state.test.ts` — catalog multiplier reaches `moistureNoiseMultiplier`; drift/recalibration curve; expiry skips the sensor; `SENSOR_DRIFT_DUE` names a registered tool; `recalibrate_sensor` charges the published fee.

These are committed tests, not executed in this pass.

## Summary

- Anchors checked: 11
- Missing anchors: 0
- Unexported anchors: 0
- lat.md references unresolved: 0
- Open findings: 6 (1 High, 2 Medium, 3 Low)
- Runtime probe: not performed — no `runtime-probed` claims made.


## Implementation-pass verification (2026-12-29)

Narrow, targeted checks only (no full-suite, no golden/API regeneration).

| Command | Result |
|---|---|
| `bunx biome check src/farmbench/engine/info-sensors.ts ... (13 touched files)` | 2 formatting errors (auto-fixed with `bunx biome check --write` on info-sensors.ts + info-economy.ts), then clean |
| `bun test tests/unit/engine/sensor-service-state.test.ts tests/duplicate-installs.test.ts` | 18 pass, 0 fail |
| `bun test tests/unit/entity-readiness/sensor-farm-weather-station.test.ts` | 6 pass, 0 fail (new regression file for WST-05..WST-09) |
| `bun test tests/unit/engine/owned-sensor-noise-farmer.test.ts` | 6 pass, 1 fail — F-01 (`weatherSignalRequests` expected 2, received 0) fails in the shared dirty tree; it exercises the paid-weather-advice lag path, not the sensor seam changed here. Re-verified F-02 (observation bands) passes. |
| `bun test tests/unit/tools/information-economy.test.ts` | 13 pass, 2 fail — "sensor-tightened tMinC keeps a signed p10 below zero" (unstationed seed-1 day-15 `tMinC.p90` is already −1.5, a shared-tree weather change) and "strip trials ..." (`trials[0]` undefined). Neither touches the sensor changes here. |
| `bun test tests/unit/agent-readiness-v6-paid-information-portfolio-farmer.test.ts` | 12 pass, 0 fail (covers `get_sensors.noiseByFocus`) |
| `bunx tsc --noEmit -p tsconfig.json` (240 s budget) | exit 0, no diagnostics |
| `bun run types` | terminated after 400 s by timeout (environment-limited: repo-wide tsc under parallel worker load); superseded by the scoped `bunx tsc` run above |

New regression tests in `tests/unit/entity-readiness/sensor-farm-weather-station.test.ts`:

- `WST-05: station drift widens the weather band and recalibration narrows it`
- `WST-06: a rain gauge tightens a moisture scouting visit`
- `WST-07: farm-wide purchase reports and stores a null field scope`
- `WST-07: createInstalledSensor coerces a farm-wide device to a null field`
- `WST-08: get_sensors publishes a real residual by catalog id and the focus multipliers`
- `WST-09: buy_sensor accepts the bare sensor/field aliases and keeps its guards`

Not regenerated (out of scope per instructions): golden hashes, reference-year
artifact, API manifest, `docs/reference/tools.json` (the buy_sensor and
get_sensors provider schemas gained the `sensor` / `field` aliases).
