# Findings and fixes — rain gauge

Counts: **0 Critical · 0 High · 4 Medium · 2 Low**.

---

## RG-10 · Medium · Rain gauge is aliased to the `soil_moisture` kind and reaches irrigation advice

- Evidence: **source-verified**
- Where: `src/farmbench/tools/registry/info-records.ts#toSensorState` (`29-38`), `src/farmbench/engine/sensor-irrigation.ts#moistureNoiseMultiplier` (`171-173`), `src/farmbench/engine/info-sensors.ts#sensorKindsForFocus` (`209-211`), `#sensorResidualCents` (`254-266`).
- Why it matters: the catalog kind is `field_sensor` (rainfall/canopy wetness), but the public `SensorState.kind` is `soil_moisture`, and the irrigation-advice multiplier accepts `soil_moisture`. An 18,000¢ gauge therefore narrows the soil-moisture irrigation recommendation by 0.72, a soil-probe function, and `sensorKindsForFocus('moisture')` also includes `field_sensor` for scouting. The kind alias is also what makes `sensorResidualCents` key the gauge under `soil_moisture`, coupling valuation and advice to a misleading name.
- Exact fix: give the gauge an explicit public kind (e.g. add `'rain_gauge'` to `SensorState['kind']`, or map it to a non-moisture kind), exclude it from `moistureNoiseMultiplier` unless rainfall is deliberately an input, and key `sensorResidualCents` off the catalog id rather than the aliased kind.
- Positive regression: after buying a gauge, irrigation advice `noiseMultiplier` is unchanged (no probe/station), while pest scouting noise falls.
- Negative regression: a soil probe still lowers irrigation advice noise; the gauge still lowers pest scouting noise.

---

## RG-11 · Medium · Expired gauge stays active for advice and NAV

- Evidence: **source-verified**
- Where: `src/farmbench/tools/registry/info-records.ts#toSensorState` (`39-50`), `src/farmbench/engine/scoring.ts#sensorCapitalCents` (`234-240`), `src/farmbench/engine/sensor-irrigation.ts#moistureNoiseMultiplier` (`162-193`), `src/farmbench/engine/info-sensors.ts#activeSensors` (`156-169`).
- Why it matters: the 1,825-day lifetime is enforced only on `info.sensors`; `state.sensors.active` is never cleared, so an expired gauge still contributes to advice and NAV, and a replacement can be bought and stack.
- Exact fix: persist/derive expiry on `SensorState` and filter both readers; add a Night expiry pass or a derived predicate.
- Positive regression: advance past day 1,825; gauge excluded from multipliers and NAV.
- Negative regression: day 1,824 still included.

---

## RG-12 · Medium · `quantity > 1` bypasses duplicate guard and stacks moisture noise

- Evidence: **source-verified**
- Where: `src/farmbench/tools/registry/info-economy.ts` (`295-374`), `src/farmbench/engine/info-sensors.ts#duplicateActiveSensor` (`171-182`), `src/farmbench/engine/sensor-irrigation.ts#moistureNoiseMultiplier` (`167-191`).
- Why it matters: one guard runs before up to ten gauges are created. `sensorNoiseMultiplier` dedupes by sensor id/field, but `moistureNoiseMultiplier` does not, so two gauges give `0.72² = 0.5184` on irrigation advice; NAV also counts each record.
- Exact fix: validate uniqueness per generated unit, or reject `quantity > 1` for sensors; dedupe `moistureNoiseMultiplier` by `${sensorId}:${fieldId ?? '*'}`.
- Positive regression: second gauge on the same field in one call → `DUPLICATE_SENSOR`.
- Negative regression: gauges on two different fields each apply once.

---

## RG-13 · Medium · Published `coverageAcres` never constrains the benefit

- Evidence: **source-verified**
- Where: `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG` (`41`, `coverageAcres: 80`), `#createInstalledSensor` (`150`), `#sensorNoiseMultiplier` (`185-202`), `src/farmbench/engine/sensor-irrigation.ts#moistureNoiseMultiplier` (`162-193`).
- Why it matters: 80 covered acres are advertised but never compared with field acres; one gauge fully benefits a 160-acre field.
- Exact fix: pass field acres and scale the benefit by `min(1, coverageAcres / acres)` (or refuse install when coverage is below field acres).
- Positive regression: gauge on a 160-acre field gets half the nominal benefit.
- Negative regression: a field at or below 80 acres gets the full 0.72.

---

## RG-14 · Low · Purchase schema omits handler aliases

- Evidence: **source-verified**
- Where: `info-economy.ts:281`; generated `input-schema-fallbacks.json` `"buy_sensor"`; `registry-types.ts:274-351` (no `sensor_id`).
- Why it matters: handler accepts `sensor`/`sensor_id`; the closed schema admits only `sensorId`.
- Exact fix: add `buy_sensor: ['sensor','sensor_id']` to `CROSSFIX_HANDLER_ARG_KEYS` or read only `sensorId`.
- Positive regression: `{ sensor: 'rain_gauge', fieldId }` validates.
- Negative regression: unknown id still `UNKNOWN_ID`.

---

## RG-15 · Low · Stale prompt/doc references and stale duplicate-guard caveat

- Evidence: **source-verified** / **committed-artifact**
- Where: prompt `sensor-03-rain-gauge.md` lines 7, 44, 73; `lat.md/agent-readiness.md`, `remediation-state.md`, `plan-prompts.md`, `navigation.md` absent; `duplicateActiveSensor` is called at `info-economy.ts:330`.
- Why it matters: the prompt says the duplicate helper has no caller; it does. The stage-3 text says the gauge does not cover moisture, while `sensorKindsForFocus('moisture')` includes `field_sensor` and the public kind is `soil_moisture`. The named implementation-map files do not exist.
- Exact fix: correct the caveat and stage text, and update the `lat.md` index references.
- Positive regression: every path and scope statement in the prompt matches source.
- Negative regression: a wrong path is reported missing.

---

## Resolved / not re-reported

- RG-01: `publishedSensorNoiseMultiplier` feeds irrigation advice instead of a separate constant.
- RG-02/RG-03: public field scope matches the focus map and residual uses the installed public kind
  (the residual/scope coupling itself is RG-10's naming concern, not a re-report of the resolved drift).
- Field existence is validated before cash and install ids are unique.
