# Findings and fixes — soil-moisture probe

Counts: **0 Critical · 2 High · 3 Medium · 2 Low**.

---

## SMP-01 · High · Sensor drift and accuracy never reach advice

- Evidence: **source-verified**
- Where: `src/farmbench/engine/sensor-irrigation.ts#moistureNoiseMultiplier` (`sensor-irrigation.ts:187-189`), `#advanceSensorDriftNight` (`96-150`), `#sensorRecalibrationEffect` (`241-254`).
- Re-verified: `sensor-irrigation.ts:187-189` (published multiplier wins; `?? accuracy` unreachable for catalog sensors); `advanceSensorDriftNight` is live from the Night pass at `machinery-system.ts:685` (source-verified).
- Why it matters: `const published = publishedSensorNoiseMultiplier(sensor.sensorId); const noise = published ?? clamp(accuracy ?? 1)`. Every catalog sensor has a published multiplier, so the `?? accuracy` branch is unreachable for installed probes. Night accrues `drift` at 0.02/day and priced recalibration writes `drift`/`accuracy`, but neither changes the advised millimetres. The advertised "probes foul and must be recalibrated" loop is cosmetic.
- Exact fix: in `moistureNoiseMultiplier`, combine the published band with persisted drift, e.g.
  `const base = published ?? clampUnit(sensor.accuracy ?? 1); const drift = clampUnit(sensor.drift ?? 0); const noise = clampUnit(base + (1 - base) * drift);`
  Keep the 0.15 product floor.
- Improved fix: `clampUnit` does not exist in `sensor-irrigation.ts`; reuse the file's inline idiom,
  e.g. `const unit = (v: number) => Math.max(0, Math.min(1, v)); const base = unit(published ?? sensor.accuracy ?? 1); const noise = unit(base + (1 - base) * unit(sensor.drift ?? 0));`.
  Also pair this with SMP-02: without a registered recalibration tool the recovery half is still unreachable.
- Positive regression: install a probe (`noise = 0.62`), advance 30 Night ticks, assert advice `noiseMultiplier` rises monotonically; run `recalibrate_sensor`, assert it falls.
- Negative regression: no drift (`drift = 0`) ⇒ advice multiplier stays exactly the published 0.62; an unrelated sensor kind does not change it.

---

## SMP-02 · High · `recalibrate_sensor` is advertised but not registered

- Evidence: **source-verified**
- Where: `src/farmbench/engine/sensor-irrigation.ts#SENSOR_RECALIBRATION_ENABLING_TOOL` (`86`), notice `135-148`, `#recalibrateSensor` (`286-351`), `#sensorRecalibrationAction` (`371-391`); no entry in `src/farmbench/tools/registry*.ts`.
- Re-verified: `recalibrate_sensor` appears only in `sensor-irrigation.ts` (`:86`, `:286`, `:371`, `:389`); no registry file registers it (source-verified).
- Why it matters: the Night notice tells the agent "use recalibrate_sensor to restore accuracy", but no such tool exists in `TOOL_REGISTRY`/`providerVisibleTools`, and `sensorRecalibrationAction` has no caller. The drift path is a dead end: the agent is told to do something impossible.
- Exact fix: register a `recalibrate_sensor` tool (order near `get_sensors` in `info-economy.ts`) with schema `{ sensorId: string }` whose handler resolves `sensorRecalibrationAction(state, sensorId)` and calls `.recalibrate(state, clock)`, returning its `UNKNOWN_SENSOR | NOT_ACTIVE | UNSUPPORTED_KIND | INSUFFICIENT_FUNDS` codes unchanged.
- Positive regression: accrue drift on a probe, call `recalibrate_sensor { sensorId }`, assert 3,500¢ repairs expense, cash falls, `drift` falls and advice noise falls.
- Negative regression: unknown sensor id returns `UNKNOWN_SENSOR` with no ledger entry and no cash change; a rain gauge returns `UNSUPPORTED_KIND`.

---

## SMP-03 · Medium · Expired sensors stay active for advice and NAV

- Evidence: **source-verified**
- Where: `src/farmbench/tools/registry/info-records.ts#toSensorState` (`28-51`, `active: true`), `src/farmbench/engine/scoring.ts#sensorCapitalCents` (`234-240`), `src/farmbench/engine/sensor-irrigation.ts#moistureNoiseMultiplier` (`162-193`), `src/farmbench/engine/info-sensors.ts#activeSensors` (`156-169`).
- Re-verified: `info-records.ts:49` writes `active: true`; `scoring.ts:234-240` keys NAV on `active`; `moistureNoiseMultiplier` has no expiry read; only `activeSensors` (`info-sensors.ts:156-169`) applies `infoNotExpired` to `info.sensors` (source-verified).
- Why it matters: expiry (`expiresYearIndex/Day`, 1,460 days for the probe) is enforced only when reading `info.sensors`. `state.sensors` has no expiry field and nothing ever sets `active: false`; advice and NAV read `state.sensors`. After the lifetime the probe keeps narrowing advice and keeps its residual, and a new probe can be bought (the duplicate guard is expiry-aware) and stack.
- Exact fix: persist the expiry on `SensorState` (or derive from `installedYearIndex/Day` + catalog `lifetimeDays`) and have both readers treat `now > expiry` as inactive; add a Night pass that stamps `active: false`, or filter in `sensorCapitalCents` and `moistureNoiseMultiplier`.
- Positive regression: advance the clock past `installed + lifetimeDays`, assert the probe is excluded from advice noise and from NAV.
- Negative regression: one day before expiry the probe still contributes and NAV still includes it.

---

## SMP-04 · Medium · `quantity > 1` bypasses the duplicate guard and stacks moisture noise

- Evidence: **source-verified**
- Where: `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` (`295-374`), `src/farmbench/engine/info-sensors.ts#duplicateActiveSensor` (`171-182`), `src/farmbench/engine/sensor-irrigation.ts#moistureNoiseMultiplier` (`167-191`).
- Re-verified: one `duplicateActiveSensor` check at `info-economy.ts:329-342`, then `Array.from({ length: quantity })` at `:367-374`; `sensorNoiseMultiplier` dedupes by `sensorId:fieldId` (`info-sensors.ts:196-198`) while `moistureNoiseMultiplier` has no dedupe (source-verified).
- Why it matters: the duplicate check runs once, then `Array.from({length: quantity})` installs up to ten identical probes on the same field. `sensorNoiseMultiplier` dedupes by `sensorId:fieldId`, but `moistureNoiseMultiplier` does not, so two probes give `0.62² = 0.3844` on the irrigation decision for 48,000¢. That contradicts "duplicate installs fail non-destructively".
- Exact fix: validate uniqueness per unit (loop `duplicateActiveSensor` for each generated id) or reject `quantity > 1` when a sensor/field pair already exists; additionally dedupe `moistureNoiseMultiplier` by `${sensorId}:${fieldId ?? '*'}`.
- Positive regression: buy 2 probes on field F in one call ⇒ second unit rejected with `DUPLICATE_SENSOR` (or whole call rejected); a later second purchase also rejected.
- Negative regression: buying one probe each on two different fields succeeds and each field sees 0.62, not 0.3844.

---

## SMP-05 · Medium · Published `coverageAcres` never constrains the benefit

- Evidence: **source-verified**
- Where: `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG` (`47-58`, `coverageAcres: 60`), `#createInstalledSensor` (`150`), `#sensorNoiseMultiplier` (`185-202`), `src/farmbench/engine/sensor-irrigation.ts#moistureNoiseMultiplier` (`162-193`).
- Re-verified: `coverageAcres: 60` at `info-sensors.ts:53`, stored at `:150`, read only by `sensorAppliesToField` (`:117-126`, field existence) - never by either noise function (source-verified).
- Why it matters: the catalog advertises 60 covered acres, but noise math never compares coverage to field acres. One 60-acre probe fully reduces noise on a 160-acre field, so the published coverage is cosmetic.
- Exact fix: pass field acres into `moistureNoiseMultiplier`/`sensorNoiseMultiplier` and scale the benefit by `min(1, coverageAcres / field.acres)` (or refuse install when `coverageAcres < field.acres`), documenting the chosen rule.
- Positive regression: probe on a 120-acre field yields a smaller benefit than on a 60-acre field.
- Negative regression: a field at or below 60 acres gets the full 0.62.

---

## SMP-06 · Low · Purchase schema omits handler aliases (corrected: certain for `sensor`, not `sensor_id`)

- Evidence: **source-verified**
- Where: `src/farmbench/tools/registry/info-economy.ts` (`281`: `stringArgAny(input, 'sensorId', 'sensor', 'sensor_id')`), generated fallback `src/farmbench/tools/input-schema-fallbacks.json` `"buy_sensor"`, `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES` (`274-351`, no explicit `sensor_id`).
- Why it matters: a schema-driven provider can only send `sensorId`; `sensor` and `sensor_id` are accepted by the handler but rejected/unknown under the closed generated schema. The handler advertises an alias surface the schema does not.
- Correction: `normalizeToolArgKeys` runs before schema validation (`runner/tool-validation.ts:110`) and mirrors snake_case keys from `GENERATED_TOOL_ARG_ALIASES`, built from every fallback key (`registry-types.ts:251-262`). Because `buy_sensor`'s fallback admits `sensorId` (stage 1), `sensor_id` is mirrored to `sensorId` and is *not* certainly rejected; `sensor` has no generated alias and is the certain gap. The finding stands for `sensor` and for the redundant `sensor_id` read.
- Exact fix: add `buy_sensor: ['sensor','sensor_id']` to `CROSSFIX_HANDLER_ARG_KEYS` in `input-schema-fallbacks.ts`, or reduce the handler to `stringArg(input, 'sensorId')`.
- Positive regression: `{ sensor: 'soil_moisture_probe', fieldId }` validates and installs.
- Negative regression: `{ sensor: 'nope' }` still returns `UNKNOWN_ID`.

---

## SMP-07 · Low · Stale prompt/doc references and stale duplicate-guard caveat

- Evidence: **source-verified** (source) / **committed-artifact** (prompt text)
- Where: prompt `sensor-01-soil-moisture-probe.md` lines 7, 75; `lat.md/` has no `agent-readiness.md`, `remediation-state.md`, `plan-prompts.md` or `navigation.md`; `info-economy.ts:330` calls `duplicateActiveSensor`.
- Correction: the duplicate-guard caveat is on prompt line **75** in the current file (line 74 is the field-existence note); every other reference is confirmed (source-verified / committed-artifact).
- Why it matters: the prompt says `duplicateActiveSensor` "has no live caller in buy_sensor", but it is called. The implementation map files the brief names are absent, so an auditor following the prompt lands on missing paths.
- Exact fix: correct the prompt caveat and either restore/rename the named `lat.md` documents or update the brief to the current `lat.md` index.
- Positive regression: a doc-link check resolves every path named by the prompt.
- Negative regression: a deliberately wrong path is reported as missing rather than silently skipped.

---

## Resolved / not re-reported

- SM-01: `publishedSensorNoiseMultiplier` is consumed at `sensor-irrigation.ts:187`; the published 0.62 band reaches advice (source-verified).
- Catalog id/price authority and field-existence-before-cash are present (`info-economy.ts:281-325`).
- `sensorResidualCents('soil_probe')` is counted once in NAV (`scoring.ts:609`).

---

## New findings (enhancement pass)

## NEW-01 · Medium · Lifetime-expired sensors permanently consume the 40-slot purchase budget

- Evidence: **source-verified**
- Where: `src/farmbench/tools/registry/info-economy.ts` (`MAX_SENSORS = 40` at `:111`; limit check `:343-349`), `src/farmbench/engine/info-sensors.ts#activeSensors` (`156-169`).
- Why it matters: `buy_sensor` checks `(info.sensors ?? []).length + quantity > MAX_SENSORS` against the raw array. Expired devices are filtered for benefit but never removed (`activeSensors` filters, it does not prune), so after 40 lifetime purchases every further `buy_sensor` returns `LIMIT_REACHED` permanently even when zero sensors are active. The agent has no in-loop removal tool. This is the same root cause as the canonical cross-report issue `yield-monitor/YM-01`.
- Exact fix: before the limit check, compute `const live = activeSensors(info.sensors, current);` and use `live.length + quantity` for the limit, writing `[...live, ...installed]` (mirror the retained-subscription pattern at `info-economy.ts:480-503`). Optionally prune in a Night maintenance pass.
- Positive regression: install 40 sensors, advance past every lifetime, buy a 41st → succeeds and drops expired rows.
- Negative regression: with 40 unexpired sensors, buying a 41st still returns `LIMIT_REACHED`.

---

## Enhancement pass summary

| ID | Disposition |
|---|---|
| SMP-01 | Confirmed (High); fix improved; Night caller re-verified |
| SMP-02 | Confirmed (High) |
| SMP-03 | Confirmed (Medium) |
| SMP-04 | Confirmed (Medium) |
| SMP-05 | Confirmed (Medium) |
| SMP-06 | Corrected (Low): certain only for `sensor`; `sensor_id` may be normalized |
| SMP-07 | Corrected (Low): prompt line 74 → 75 |
| NEW-01 | New (Medium): expired sensors exhaust `MAX_SENSORS` |

Enhanced counts: **0 Critical · 2 High · 4 Medium · 2 Low** (confirmed 5 / corrected 2 / invalidated 0 / new 1).

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-MMP-AU` - MMP filing records effective AU; handler RangeErrors become envelopes. Source: `tools/registry/compliance.ts; engine/manure-management.ts; engine/state/manure-invariants.ts`. Test: `tests/unit/engine/enh-mmp-capacity.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
