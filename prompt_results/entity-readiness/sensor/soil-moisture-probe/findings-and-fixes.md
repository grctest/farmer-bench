# Findings and fixes — soil-moisture probe

Counts: **0 Critical · 2 High · 3 Medium · 2 Low**.

---

## SMP-01 · High · Sensor drift and accuracy never reach advice

- Evidence: **source-verified**
- Where: `src/farmbench/engine/sensor-irrigation.ts#moistureNoiseMultiplier` (`sensor-irrigation.ts:187-189`), `#advanceSensorDriftNight` (`96-150`), `#sensorRecalibrationEffect` (`241-254`).
- Why it matters: `const published = publishedSensorNoiseMultiplier(sensor.sensorId); const noise = published ?? clamp(accuracy ?? 1)`. Every catalog sensor has a published multiplier, so the `?? accuracy` branch is unreachable for installed probes. Night accrues `drift` at 0.02/day and priced recalibration writes `drift`/`accuracy`, but neither changes the advised millimetres. The advertised "probes foul and must be recalibrated" loop is cosmetic.
- Exact fix: in `moistureNoiseMultiplier`, combine the published band with persisted drift, e.g.
  `const base = published ?? clampUnit(sensor.accuracy ?? 1); const drift = clampUnit(sensor.drift ?? 0); const noise = clampUnit(base + (1 - base) * drift);`
  Keep the 0.15 product floor.
- Positive regression: install a probe (`noise = 0.62`), advance 30 Night ticks, assert advice `noiseMultiplier` rises monotonically; run `recalibrate_sensor`, assert it falls.
- Negative regression: no drift (`drift = 0`) ⇒ advice multiplier stays exactly the published 0.62; an unrelated sensor kind does not change it.

---

## SMP-02 · High · `recalibrate_sensor` is advertised but not registered

- Evidence: **source-verified**
- Where: `src/farmbench/engine/sensor-irrigation.ts#SENSOR_RECALIBRATION_ENABLING_TOOL` (`86`), notice `135-148`, `#recalibrateSensor` (`286-351`), `#sensorRecalibrationAction` (`371-391`); no entry in `src/farmbench/tools/registry*.ts`.
- Why it matters: the Night notice tells the agent "use recalibrate_sensor to restore accuracy", but no such tool exists in `TOOL_REGISTRY`/`providerVisibleTools`, and `sensorRecalibrationAction` has no caller. The drift path is a dead end: the agent is told to do something impossible.
- Exact fix: register a `recalibrate_sensor` tool (order near `get_sensors` in `info-economy.ts`) with schema `{ sensorId: string }` whose handler resolves `sensorRecalibrationAction(state, sensorId)` and calls `.recalibrate(state, clock)`, returning its `UNKNOWN_SENSOR | NOT_ACTIVE | UNSUPPORTED_KIND | INSUFFICIENT_FUNDS` codes unchanged.
- Positive regression: accrue drift on a probe, call `recalibrate_sensor { sensorId }`, assert 3,500¢ repairs expense, cash falls, `drift` falls and advice noise falls.
- Negative regression: unknown sensor id returns `UNKNOWN_SENSOR` with no ledger entry and no cash change; a rain gauge returns `UNSUPPORTED_KIND`.

---

## SMP-03 · Medium · Expired sensors stay active for advice and NAV

- Evidence: **source-verified**
- Where: `src/farmbench/tools/registry/info-records.ts#toSensorState` (`28-51`, `active: true`), `src/farmbench/engine/scoring.ts#sensorCapitalCents` (`234-240`), `src/farmbench/engine/sensor-irrigation.ts#moistureNoiseMultiplier` (`162-193`), `src/farmbench/engine/info-sensors.ts#activeSensors` (`156-169`).
- Why it matters: expiry (`expiresYearIndex/Day`, 1,460 days for the probe) is enforced only when reading `info.sensors`. `state.sensors` has no expiry field and nothing ever sets `active: false`; advice and NAV read `state.sensors`. After the lifetime the probe keeps narrowing advice and keeps its residual, and a new probe can be bought (the duplicate guard is expiry-aware) and stack.
- Exact fix: persist the expiry on `SensorState` (or derive from `installedYearIndex/Day` + catalog `lifetimeDays`) and have both readers treat `now > expiry` as inactive; add a Night pass that stamps `active: false`, or filter in `sensorCapitalCents` and `moistureNoiseMultiplier`.
- Positive regression: advance the clock past `installed + lifetimeDays`, assert the probe is excluded from advice noise and from NAV.
- Negative regression: one day before expiry the probe still contributes and NAV still includes it.

---

## SMP-04 · Medium · `quantity > 1` bypasses the duplicate guard and stacks moisture noise

- Evidence: **source-verified**
- Where: `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` (`295-374`), `src/farmbench/engine/info-sensors.ts#duplicateActiveSensor` (`171-182`), `src/farmbench/engine/sensor-irrigation.ts#moistureNoiseMultiplier` (`167-191`).
- Why it matters: the duplicate check runs once, then `Array.from({length: quantity})` installs up to ten identical probes on the same field. `sensorNoiseMultiplier` dedupes by `sensorId:fieldId`, but `moistureNoiseMultiplier` does not, so two probes give `0.62² = 0.3844` on the irrigation decision for 48,000¢. That contradicts "duplicate installs fail non-destructively".
- Exact fix: validate uniqueness per unit (loop `duplicateActiveSensor` for each generated id) or reject `quantity > 1` when a sensor/field pair already exists; additionally dedupe `moistureNoiseMultiplier` by `${sensorId}:${fieldId ?? '*'}`.
- Positive regression: buy 2 probes on field F in one call ⇒ second unit rejected with `DUPLICATE_SENSOR` (or whole call rejected); a later second purchase also rejected.
- Negative regression: buying one probe each on two different fields succeeds and each field sees 0.62, not 0.3844.

---

## SMP-05 · Medium · Published `coverageAcres` never constrains the benefit

- Evidence: **source-verified**
- Where: `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG` (`47-58`, `coverageAcres: 60`), `#createInstalledSensor` (`150`), `#sensorNoiseMultiplier` (`185-202`), `src/farmbench/engine/sensor-irrigation.ts#moistureNoiseMultiplier` (`162-193`).
- Why it matters: the catalog advertises 60 covered acres, but noise math never compares coverage to field acres. One 60-acre probe fully reduces noise on a 160-acre field, so the published coverage is cosmetic.
- Exact fix: pass field acres into `moistureNoiseMultiplier`/`sensorNoiseMultiplier` and scale the benefit by `min(1, coverageAcres / field.acres)` (or refuse install when `coverageAcres < field.acres`), documenting the chosen rule.
- Positive regression: probe on a 120-acre field yields a smaller benefit than on a 60-acre field.
- Negative regression: a field at or below 60 acres gets the full 0.62.

---

## SMP-06 · Low · Purchase schema omits handler aliases

- Evidence: **source-verified**
- Where: `src/farmbench/tools/registry/info-economy.ts` (`281`: `stringArgAny(input, 'sensorId', 'sensor', 'sensor_id')`), generated fallback `src/farmbench/tools/input-schema-fallbacks.json` `"buy_sensor"`, `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES` (`274-351`, no `sensor_id`).
- Why it matters: a schema-driven provider can only send `sensorId`; `sensor` and `sensor_id` are accepted by the handler but rejected/unknown under the closed generated schema. The handler advertises an alias surface the schema does not.
- Exact fix: add `buy_sensor: ['sensor','sensor_id']` to `CROSSFIX_HANDLER_ARG_KEYS` in `input-schema-fallbacks.ts`, or reduce the handler to `stringArg(input, 'sensorId')`.
- Positive regression: `{ sensor: 'soil_moisture_probe', fieldId }` validates and installs.
- Negative regression: `{ sensor: 'nope' }` still returns `UNKNOWN_ID`.

---

## SMP-07 · Low · Stale prompt/doc references and stale duplicate-guard caveat

- Evidence: **source-verified** (source) / **committed-artifact** (prompt text)
- Where: prompt `sensor-01-soil-moisture-probe.md` lines 7, 74; `lat.md/` has no `agent-readiness.md`, `remediation-state.md`, `plan-prompts.md` or `navigation.md`; `info-economy.ts:330` calls `duplicateActiveSensor`.
- Why it matters: the prompt says `duplicateActiveSensor` "has no live caller in buy_sensor", but it is called. The implementation map files the brief names are absent, so an auditor following the prompt lands on missing paths.
- Exact fix: correct the prompt caveat and either restore/rename the named `lat.md` documents or update the brief to the current `lat.md` index.
- Positive regression: a doc-link check resolves every path named by the prompt.
- Negative regression: a deliberately wrong path is reported as missing rather than silently skipped.

---

## Resolved / not re-reported

- SM-01: `publishedSensorNoiseMultiplier` is consumed at `sensor-irrigation.ts:187`; the published 0.62 band reaches advice (source-verified).
- Catalog id/price authority and field-existence-before-cash are present (`info-economy.ts:281-325`).
- `sensorResidualCents('soil_probe')` is counted once in NAV (`scoring.ts:609`).
