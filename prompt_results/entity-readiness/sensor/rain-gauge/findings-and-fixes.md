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
- Re-verified: `info-records.ts:29-38` (rain_gauge -> `soil_moisture`), `sensor-irrigation.ts:171-173` (accepts `soil_moisture`), `info-sensors.ts:209-211` (`moisture` includes `field_sensor`), `:254-266` (residual keyed by kind) (source-verified).
- Fix assessment: **valid as written**; the `sensorId`-keyed residual also fixes MT-03's fragile remap in the same change, so land them together.

---

## RG-11 · Medium · Expired gauge stays active for advice and NAV

- Evidence: **source-verified**
- Where: `src/farmbench/tools/registry/info-records.ts#toSensorState` (`39-50`), `src/farmbench/engine/scoring.ts#sensorCapitalCents` (`234-240`), `src/farmbench/engine/sensor-irrigation.ts#moistureNoiseMultiplier` (`162-193`), `src/farmbench/engine/info-sensors.ts#activeSensors` (`156-169`).
- Why it matters: the 1,825-day lifetime is enforced only on `info.sensors`; `state.sensors.active` is never cleared, so an expired gauge still contributes to advice and NAV, and a replacement can be bought and stack.
- Exact fix: persist/derive expiry on `SensorState` and filter both readers; add a Night expiry pass or a derived predicate.
- Positive regression: advance past day 1,825; gauge excluded from multipliers and NAV.
- Negative regression: day 1,824 still included.
- Re-verified: `info-records.ts:39-50` (`active: true`), `scoring.ts:234-240`, `sensor-irrigation.ts:162-193`, `info-sensors.ts:156-169` (source-verified).
- Fix collision: same root cause as WST-13 and MT-02; one fix in the shared sensor owner.

---

## RG-12 · Medium · `quantity > 1` bypasses duplicate guard and stacks moisture noise

- Evidence: **source-verified**
- Where: `src/farmbench/tools/registry/info-economy.ts` (`295-374`), `src/farmbench/engine/info-sensors.ts#duplicateActiveSensor` (`171-182`), `src/farmbench/engine/sensor-irrigation.ts#moistureNoiseMultiplier` (`167-191`).
- Why it matters: one guard runs before up to ten gauges are created. `sensorNoiseMultiplier` dedupes by sensor id/field, but `moistureNoiseMultiplier` does not, so two gauges give `0.72² = 0.5184` on irrigation advice; NAV also counts each record.
- Exact fix: validate uniqueness per generated unit, or reject `quantity > 1` for sensors; dedupe `moistureNoiseMultiplier` by `${sensorId}:${fieldId ?? '*'}`.
- Positive regression: second gauge on the same field in one call → `DUPLICATE_SENSOR`.
- Negative regression: gauges on two different fields each apply once.
- Re-verified: `info-economy.ts:295-302` (quantity 1..10), `:329-342` (one guard), `:367-374` (loop), `info-sensors.ts:171-182`, `sensor-irrigation.ts:167-191` (no dedupe) (source-verified).
- Fix collision: same root cause as WST-14 and MT-06; one fix, one test.

---

## RG-13 · Medium · Published `coverageAcres` never constrains the benefit

- Evidence: **source-verified**
- Where: `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG` (`41`, `coverageAcres: 80`), `#createInstalledSensor` (`150`), `#sensorNoiseMultiplier` (`185-202`), `src/farmbench/engine/sensor-irrigation.ts#moistureNoiseMultiplier` (`162-193`).
- Why it matters: 80 covered acres are advertised but never compared with field acres; one gauge fully benefits a 160-acre field.
- Exact fix: pass field acres and scale the benefit by `min(1, coverageAcres / acres)` (or refuse install when coverage is below field acres).
- Positive regression: gauge on a 160-acre field gets half the nominal benefit.
- Negative regression: a field at or below 80 acres gets the full 0.72.
- Re-verified: `coverageAcres: 80` is `SENSOR_CATALOG` `info-sensors.ts:41` and is copied at `createInstalledSensor` `:150`, but neither `sensorNoiseMultiplier` `:185-202` nor `moistureNoiseMultiplier` `sensor-irrigation.ts:162-193` reads it (source-verified).

---

## RG-14 · Low · Purchase schema omits handler aliases

- Evidence: **source-verified**
- Where: `info-economy.ts:281`; generated `input-schema-fallbacks.json` `"buy_sensor"`; `registry-types.ts:274-351` (no `sensor_id`).
- Why it matters: handler accepts `sensor`/`sensor_id`; the closed schema admits only `sensorId`.
- Exact fix: add `buy_sensor: ['sensor','sensor_id']` to `CROSSFIX_HANDLER_ARG_KEYS` or read only `sensorId`.
- Positive regression: `{ sensor: 'rain_gauge', fieldId }` validates.
- Negative regression: unknown id still `UNKNOWN_ID`.
- Re-verified: `info-economy.ts:281` reads the aliases; `TOOL_ARG_ALIASES` `registry-types.ts:274-351` has no `sensor`/`sensor_id` key (source-verified).
- Fix collision: same alias gap as WST-15 and MT-04; fix the alias table once.

---

## RG-15 · Low · Stale prompt/doc references and stale duplicate-guard caveat

- Evidence: **source-verified** / **committed-artifact**
- Where: prompt `sensor-03-rain-gauge.md` lines 7, 44, 73; `lat.md/agent-readiness.md`, `remediation-state.md`, `plan-prompts.md`, `navigation.md` absent; `duplicateActiveSensor` is called at `info-economy.ts:330`.
- Why it matters: the prompt says the duplicate helper has no caller; it does. The stage-3 text says the gauge does not cover moisture, while `sensorKindsForFocus('moisture')` includes `field_sensor` and the public kind is `soil_moisture`. The named implementation-map files do not exist.
- Exact fix: correct the caveat and stage text, and update the `lat.md` index references.
- Positive regression: every path and scope statement in the prompt matches source.
- Negative regression: a wrong path is reported missing.
- Re-verified: `duplicateActiveSensor` called at `info-economy.ts:330`; `sensorKindsForFocus('moisture')` includes `field_sensor` (`info-sensors.ts:209-211`) and the public kind is `soil_moisture` (`info-records.ts:29-38`); `lat.md/` has no `agent-readiness.md`, `remediation-state.md`, `plan-prompts.md` or `navigation.md` (source-verified / committed-artifact).

---

## Resolved / not re-reported

- RG-01: `publishedSensorNoiseMultiplier` feeds irrigation advice instead of a separate constant.
- RG-02/RG-03: public field scope matches the focus map and residual uses the installed public kind
  (the residual/scope coupling itself is RG-10's naming concern, not a re-report of the resolved drift).
- Field existence is validated before cash and install ids are unique.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| RG-10 | **Confirmed** - `info-records.ts:29-38`, `sensor-irrigation.ts:171-173`, `info-sensors.ts:209-211`. |
| RG-11 | **Confirmed** - same root cause as WST-13/MT-02. |
| RG-12 | **Confirmed** - same root cause as WST-14/MT-06. |
| RG-13 | **Confirmed** - coverage stored at `info-sensors.ts:150`, read by no multiplier. |
| RG-14 | **Confirmed** - same alias gap as WST-15/MT-04. |
| RG-15 | **Confirmed** - stale prompt caveat and stage text; four lat.md files absent. |

Counts: confirmed 6 · corrected 0 · invalidated 0 · new 0. Runtime not re-probed; all dispositions are
source-verified.
