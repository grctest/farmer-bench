# Findings and fixes — farm weather station

Counts: **0 Critical · 3 High · 2 Medium · 2 Low**.

---

## WST-10 · High · Farm-wide station can be silently field-bound

- Evidence: **source-verified**
- Where: `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` (`303-325`, `328`, `368-373`), `src/farmbench/engine/info-sensors.ts#createInstalledSensor` (`129-153`), `#weatherSensorMultiplier` (`234-239`), `#sensorNoiseMultiplier` (`195`).
- Re-verified: `info-economy.ts:303-325` (field required only when `coverageAcres !== null`), `:328` (`fieldScope`), `:367-374` (install loop), `info-sensors.ts:122` (farm-wide returns true), `:195` (field-scoped skip), `:234-239` (farm-wide query passes `null`) (source-verified).
- Why it matters: a farm-wide device (`coverageAcres: null`) does not require a field id, but accepts and stores one. `weatherSensorMultiplier` queries with `fieldId = null`, and `sensorNoiseMultiplier` skips any sensor whose stored `fieldId` is non-null. A station bought with `field_id` therefore stops improving weather forecasts, weather advice and imagery while still costing 65,000¢.
- Exact fix: in `buy_sensor`, when `sensor.coverageAcres === null`, reject a non-empty `fieldId` with `VALIDATION_ERROR` (or ignore it and pass `null` to `createInstalledSensor`).
- Positive regression: `buy_sensor { sensorId: 'farm_weather_station', fieldId: 'F1' }` returns `VALIDATION_ERROR` (or installs with `fieldId: null`) and `weatherSensorMultiplier` sees it.
- Negative regression: `buy_sensor { sensorId: 'soil_moisture_probe', fieldId: 'F1' }` still installs field-bound; a station with no field id still works farm-wide.

---

## WST-11 · High · Drift and accuracy never reach weather or moisture reads

- Evidence: **source-verified**
- Where: `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier` (`185-202`), `src/farmbench/engine/sensor-irrigation.ts#moistureNoiseMultiplier` (`187-189`), `#advanceSensorDriftNight` (`96-150`), `#sensorRecalibrationEffect` (`241-254`).
- Why it matters: Night accrues drift on the station (it is in `RECALIBRABLE_SENSOR_KINDS`), and recalibration writes `drift`/`accuracy`, but `sensorNoiseMultiplier` multiplies the install-time `noiseMultiplier` and `moistureNoiseMultiplier` uses the published value with `?? accuracy` (unreachable). No read ever widens with drift, so servicing the station is pointless.
- Exact fix: in both multipliers, derive `base` from the published/stored band and apply persisted drift, e.g. `const noise = clampUnit(base + (1 - base) * clampUnit(sensor.drift ?? 0))`; keep the 0.15 floor and the existing dedupe.
- Positive regression: station with 30 nights of drift produces a wider forecast/advice band than a fresh station; recalibration narrows it.
- Negative regression: `drift = 0` reproduces today's exact 0.5 band.
- Re-verified: `info-sensors.ts:185-202` (`sensor.noiseMultiplier` at `:199`), `sensor-irrigation.ts:162-193` (`published ?? accuracy` at `:187-189`), Night caller `machinery-system.ts:685`, effect curve `sensor-irrigation.ts:241-254` (source-verified).
- Improved fix: the proposed `sensor.drift` read does not compile as written - `sensorNoiseMultiplier` receives `InstalledSensor` (`info-sensors.ts:185-202`), which has no `drift` field; drift lives only on `SensorState` in `state.sensors`, advanced by `advanceSensorDriftNight` (`sensor-irrigation.ts:96-150`). Apply drift inside `moistureNoiseMultiplier` (it does receive `SensorState`), and for the weather/scouting paths either switch them to `state.sensors` or mirror the drifted accuracy into `info.sensors` once per Night. Do not add a second drift store. Regression: additionally assert that a farm-wide station with drift still widens `weatherSensorMultiplier` after the mapping change.

---

## WST-12 · High · `recalibrate_sensor` is advertised but not registered

- Evidence: **source-verified**
- Where: `src/farmbench/engine/sensor-irrigation.ts#SENSOR_RECALIBRATION_ENABLING_TOOL` (`86`), notice `135-148`, `#recalibrateSensor` (`286-351`), `#sensorRecalibrationAction` (`371-391`); no `TOOL_REGISTRY` entry.
- Why it matters: the drift notice names a tool that does not exist; the station's paid recovery is unreachable.
- Exact fix: register `recalibrate_sensor` with schema `{ sensorId: string }` and a handler that calls `sensorRecalibrationAction(state, sensorId)?.recalibrate(state, clock)`, preserving `UNKNOWN_SENSOR | NOT_ACTIVE | UNSUPPORTED_KIND | INSUFFICIENT_FUNDS`.
- Positive regression: drifted station → `recalibrate_sensor` debits 3,500¢, reduces drift, advice band narrows.
- Negative regression: unknown id → `UNKNOWN_SENSOR`, no cash move; rain gauge → `UNSUPPORTED_KIND`.
- Re-verified: `SENSOR_RECALIBRATION_ENABLING_TOOL` `sensor-irrigation.ts:86`, notice `:135-148`, `recalibrateSensor` `:286-351`, `sensorRecalibrationAction` `:371-391`, and no `recalibrate_sensor` entry anywhere under `src/farmbench/tools/` (source-verified).

---

## WST-13 · Medium · Expired station stays active for advice and NAV

- Evidence: **source-verified**
- Where: `src/farmbench/tools/registry/info-records.ts#toSensorState` (`39-50`), `src/farmbench/engine/scoring.ts#sensorCapitalCents` (`234-240`), `src/farmbench/engine/sensor-irrigation.ts#moistureNoiseMultiplier` (`162-193`), `src/farmbench/engine/info-sensors.ts#activeSensors` (`156-169`).
- Why it matters: the 3,650-day lifetime is enforced only on `info.sensors`; `state.sensors.active` is set true once and never cleared, so after expiry the station still contributes to advice and NAV, and a replacement can be purchased and stack.
- Exact fix: persist expiry on `SensorState` (or derive from install date + catalog life) and filter both readers; add a Night expiry pass or a derived predicate.
- Positive regression: advance past day 3,650; station excluded from multipliers and NAV.
- Negative regression: day 3,649 still included.
- Re-verified: `toSensorState` `info-records.ts:39-50` (`active: true`), `sensorCapitalCents` `scoring.ts:234-240`, `activeSensors` `info-sensors.ts:156-169` (source-verified).
- Fix collision: MT-02 (market-data-terminal) and RG-11 (rain-gauge) are the same root cause; implement once in the shared sensor owner with one regression suite.

---

## WST-14 · Medium · `quantity > 1` bypasses duplicate guard and double counts

- Evidence: **source-verified**
- Where: `src/farmbench/tools/registry/info-economy.ts` (`295-374`), `src/farmbench/engine/info-sensors.ts#duplicateActiveSensor` (`171-182`), `src/farmbench/engine/sensor-irrigation.ts#moistureNoiseMultiplier` (`167-191`), `src/farmbench/engine/scoring.ts#sensorCapitalCents` (`234-240`).
- Why it matters: the guard runs once, then up to ten stations are created. `sensorNoiseMultiplier` dedupes by `sensorId:fieldId`, but `moistureNoiseMultiplier` does not, so two stations give `0.5² = 0.25` on irrigation advice; NAV counts both records. The advertised "duplicate installs fail" is false for multi-unit calls.
- Exact fix: check duplicates per generated unit (or reject `quantity > 1` for sensors), and dedupe `moistureNoiseMultiplier` by `${sensorId}:${fieldId ?? '*'}`.
- Positive regression: second station in one call (or a later call) → `DUPLICATE_SENSOR`.
- Negative regression: two different sensor kinds on the farm both apply.
- Re-verified: `info-economy.ts:295-302` (quantity 1..10), `:329-342` (one duplicate check), `:367-374` (install loop), `info-sensors.ts:171-182`, `sensor-irrigation.ts:162-193` (no dedupe) (source-verified).
- Fix collision: MT-06 (market-data-terminal) and RG-12 (rain-gauge) are the same root cause; one fix, one test.

---

## WST-15 · Low · Purchase schema omits handler aliases

- Evidence: **source-verified**
- Where: `info-economy.ts:281`; generated `input-schema-fallbacks.json` `"buy_sensor"`; `registry-types.ts:274-351` (no `sensor_id`).
- Why it matters: handler accepts `sensor`/`sensor_id`; the closed schema admits only `sensorId`.
- Exact fix: add `buy_sensor: ['sensor','sensor_id']` to `CROSSFIX_HANDLER_ARG_KEYS` or read only `sensorId`.
- Positive regression: `{ sensor: 'farm_weather_station' }` validates.
- Negative regression: unknown id still `UNKNOWN_ID`.
- Re-verified: handler aliases `info-economy.ts:281` (`stringArgAny(input,'sensorId','sensor','sensor_id')`) versus `TOOL_ARG_ALIASES` `registry-types.ts:274-351`, which has no `sensor`/`sensor_id` entry (source-verified).
- Fix collision: MT-04 (market-data-terminal) and RG-14 (rain-gauge) are the same alias gap; fix the alias table once.

---

## WST-16 · Low · Stale prompt/doc references

- Evidence: **source-verified** / **committed-artifact**
- Where: prompt `sensor-02-farm-weather-station.md` lines 7, 73; `lat.md/agent-readiness.md`, `remediation-state.md`, `plan-prompts.md`, `navigation.md` absent; `duplicateActiveSensor` is called at `info-economy.ts:330`.
- Why it matters: the prompt says the duplicate helper has no caller; it does. The named implementation-map files do not exist.
- Exact fix: correct the caveat and update the `lat.md` index references.
- Positive regression: every path named by the prompt resolves.
- Negative regression: a wrong path is reported missing.
- Re-verified: `duplicateActiveSensor` is called at `info-economy.ts:330`; `lat.md/` has no `agent-readiness.md`, `remediation-state.md`, `plan-prompts.md` or `navigation.md` (glob of `lat.md/*.md`); `buildDayPrompt` `providers/prompt.ts:492` has no sensor reference (source-verified / committed-artifact).

---

## Resolved / not re-reported

- WST-01: `publishedSensorNoiseMultiplier` is the shared published band consumed by advice (`sensor-irrigation.ts:187`).
- WST-02/WST-03: station multiplier is live in advice, observation and imagery (`imagery.ts:171`, `observe.ts:536`, `info-advice.ts:545`); residual is at catalog cost.
- Farm-wide acquisition with no field id works and forged id/price are rejected.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| WST-10 | **Confirmed** - `info-economy.ts:303-374`, `info-sensors.ts:122,195,234-239`. |
| WST-11 | **Confirmed** - drift is written on `state.sensors` but never read; fix needs improvement (multiplier sees `InstalledSensor`, not `SensorState`). |
| WST-12 | **Confirmed** - `recalibrate_sensor` has no registry entry anywhere under `src/farmbench/tools/`. |
| WST-13 | **Confirmed** - same root cause as MT-02/RG-11. |
| WST-14 | **Confirmed** - same root cause as MT-06/RG-12. |
| WST-15 | **Confirmed** - same root cause as MT-04/RG-14. |
| WST-16 | **Confirmed** - prompt caveat and lat.md index are stale. |

Counts: confirmed 7 · corrected 0 · invalidated 0 · new 0. Runtime not re-probed; all dispositions are source-verified.
