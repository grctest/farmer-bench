# Findings and fixes: rain gauge

Evidence: **source-verified** unless labelled **historical**. No runtime probe. Frame `rain-gauge-audit-2026` / `standard` / default opening / 365 days (recorded, not executed).

Severity: Critical = core-loop blocker / corruption / money mint; High = advertised capability dead, materially misleading, exploitable or major compliance gap; Medium = partial mechanic, hidden state or material friction; Low = localized schema/doc/helper drift.

## Ranked findings

### F-01 (Medium, historical RG-01) — moisture scope still has three disagreeing authorities

- **Where (source-verified):**
  - `src/farmbench/engine/info-sensors.ts#sensorKindsForFocus` (`:223-234`): `moisture → ['weather_station','soil_probe','field_sensor']` (gauge included).
  - `src/farmbench/tools/registry/info-economy.ts#scout_field_visit` (`:679-688`): inline `moisture → ['weather_station','soil_probe']` (gauge excluded).
  - `src/farmbench/engine/sensor-irrigation.ts#moistureNoiseMultiplier` (`:189-236`) with `src/farmbench/tools/registry/info-records.ts#toSensorState` (`:28-38`): `rain_gauge` is filed as public kind `soil_moisture`, so the gauge **is** counted in irrigation advice via `publishedSensorNoiseMultiplier`.
- **Why it matters:** one physical device is in/out of "moisture" depending on which authority is consulted. The focus-map branch has no live caller (`scoutingSensorMultiplier` is only called with `'pest'` at `field-work.ts:848`), so today's observable behavior is inconsistent but latent: paid moisture scouting excludes the gauge while irrigation advice includes it. This is hidden authority drift, not an exploit.
- **Exact fix:** (1) in `info-sensors.ts#sensorKindsForFocus`, change `moisture` to `['weather_station','soil_probe']`; (2) in `info-economy.ts#scout_field_visit`, replace the inline ternary (`:681-685`) with `sensorKindsForFocus(focus)` so there is one authority; (3) in `sensor-irrigation.ts#moistureNoiseMultiplier`, select the gauge explicitly by `sensor.sensorId === 'rain_gauge'` with the published baseline instead of relying on the `soil_moisture` alias, and in `info-records.ts#toSensorState` stop relabelling the gauge as `soil_moisture` (update `sensorResidualCents` mapping in `info-sensors.ts#sensorResidualCents:273-280` accordingly). Keep irrigation advice using `publishedSensorNoiseMultiplier` (the RG-01 remediation).
- **Positive regression:** a rain gauge lowers `pest`/`weed`/`stand` scouting noise and irrigation-advice error (published 0.72 baseline) but leaves paid `moisture` scouting noise unchanged; all three paths derive from `sensorKindsForFocus` or an explicit rain-gauge id.
- **Negative regression:** with no gauge, moisture scouting and irrigation advice keep baseline noise; a soil probe still lowers both; an on-farm weather station still lowers weather/forecast advice only.

### F-02 (Medium, historical RG-02) — `get_sensors` advertises a per-focus multiplier it never returns

- **Where (source-verified):** `info-economy.ts` `get_sensors` description (`:434-435`) promises "the current observation-noise multiplier by focus"; the returned data object (`:439-461`) contains only `sensors`, `expired`, `catalogue`, `catalogAuthority`, `residualBySensorId`.
- **Why it matters:** an agent budgeting a purchase cannot see the before/after band the tool claims to publish, and must reconstruct it from scouting helpers. Materially misleading readout with no settlement consequence.
- **Exact fix:** add `noiseMultiplierByFocus` to `get_sensors` data, computed from `scoutingSensorMultiplier(info.sensors, focus, fieldId, current)`, `weatherSensorMultiplier` and `marketSensorMultiplier` for each focus, labelled with `src/farmbench/engine/observe.ts#ADVISORY_PROJECTION_BASIS` and `settlementInput: false`; or delete the advertising clause from the description at `:435`. Preferred: add the field (keeps the promise honest) rather than remove capability.
- **Positive regression:** after buying a gauge, `get_sensors.noiseMultiplierByFocus.pest` (on the bound field) equals 0.72 and `moisture` equals 1 unless a probe/station exists.
- **Negative regression:** before purchase every focus returns 1; a farm-wide weather station changes only the weather focus; no returned value is marked as a settlement input.

### F-03 (Medium, historical RG-06) — two public sensor catalogs disagree in price and content

- **Where (source-verified):** `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG` (`:34-95`) is the debited authority (`rain_gauge` 18,000¢, probe 24,000¢, station 65,000¢, monitor 42,000¢, terminal 12,000¢). `src/farmbench/catalog/data/sensors/sensors.json` (via `src/farmbench/catalog/sensors.ts#loadSensorCatalog`, exported by `src/farmbench/public/catalog.ts:133`) lists only probe 45,000¢, station 180,000¢, monitor 220,000¢, with `accuracy_pct`/`noise_pct`/`outage_probability_pct` fields and **no `rain_gauge` or `market_terminal`**.
- **Why it matters:** a public catalog export shows prices 1.9–2.8× the cash actually debited and omits the audited device entirely. Materially misleading to any agent that discovers the public catalog rather than the authoritative `get_sensors.catalogue`.
- **Exact fix:** make `catalog/data/sensors/sensors.json` generated from `SENSOR_CATALOG` (or change `public/catalog.ts` to export the engine catalog and deprecate `loadSensorCatalog` as an authority), add the `rain_gauge` and `market_terminal` rows, align every `cost_cents` to the debited values, and label the JSON's accuracy/noise/outage fields as advisory metadata rather than a second fidelity authority.
- **Positive regression:** every id and price in the public catalog equals `SENSOR_CATALOG` and `get_sensors.catalogue`, including `rain_gauge` at 18,000¢.
- **Negative regression:** a mismatched price or missing id fails catalog-load/export validation instead of shipping; `buy_sensor` always debits the same published 18,000¢.

### F-04 (Medium, new) — one gauge, two fidelity bands: static scouting vs Night-drifting irrigation

- **Where (source-verified):** scouting reads `InstalledSensor.noiseMultiplier` (static 0.72) via `info-sensors.ts#sensorNoiseMultiplier` (`info-economy.ts:679-688`, `field-work.ts:848`). Irrigation reads the public mirror via `sensor-irrigation.ts#moistureNoiseMultiplier` (`:189-236`); Night `advanceSensorDriftNight` (`:101-155`, called by `machinery-system.ts:682`) and priced `recalibrateSensor` (`:326-...`) mutate only `state.sensors`.
- **Why it matters:** after drift accrues, the same gauge is "0.72-precise" to scouting and "0.72×(1+drift)" to irrigation. An agent paying to recalibrate sees irrigation error shrink but no change in scouting reads — hidden state and material friction on a paid recovery.
- **Exact fix:** make one persisted fidelity authority for both: add `drift`/`accuracy` to `InstalledSensor` (`info-state.ts:24-39`) seeded by `createInstalledSensor` (`info-sensors.ts:147-171`); have `advanceSensorDriftNight` and `recalibrateSensor` write both `state.sensors` and `extendedSystems.infoNetwork.sensors`; fold `accuracy`/`drift` into `sensorNoiseMultiplier` (`info-sensors.ts:203-220`) using the same `accuracyFactor` curve as `moistureNoiseMultiplier`.
- **Positive regression:** after a drifted night, both `scout_field_visit.sensorMultiplier` and `schedule_irrigation.advice.noiseMultiplier` rise; a paid `recalibrate_sensor` lowers both to the 0.72 baseline.
- **Negative regression:** with no drift and no recalibration, all consumers see exactly 0.72 (byte-identical to current no-drift behavior); an expired gauge is excluded from both.

### F-05 (Low, historical RG-05) — handler aliases `sensor`/`sensor_id` are rejected at the boundary

- **Where (source-verified):** `info-economy.ts:283` reads `stringArgAny(input, 'sensorId', 'sensor', 'sensor_id')`, but `src/farmbench/tools/input-schema-fallbacks.json` `buy_sensor` advertises only `sensorId` (plus `field_id`/`fieldId`, `quantity`, `action`), and `registry.ts#VALIDATION_ARG_KEYS` (`:638-653`) has no `sensor_id`; the closed Ajv schema (`tool-validation.ts#validateToolArgs:290-316`) rejects the extra key even though `normalizeToolArgKeys` mirrors it.
- **Why it matters:** a provider that follows the handler's documented aliases gets `VALIDATION_ERROR` instead of a purchase.
- **Exact fix:** add `sensor` and `sensor_id` to `buy_sensor` in `input-schema-fallbacks.json` and to `ALL_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:1168`), or remove both from `stringArgAny` in `info-economy.ts:283` if the canonical key is intended to be the only one.
- **Positive regression:** `buy_sensor(sensor_id='rain_gauge', field_id='f1')` and `buy_sensor(sensorId='rain_gauge', fieldId='f1')` both install and debit 18,000¢ once.
- **Negative regression:** `sensor_id='not_a_sensor'` returns `UNKNOWN_ID` with the published id list and posts no cash; no price key is accepted on either spelling.

### F-06 (Low, historical RG-09) — `infoNetwork.sensors` is outside invariant coverage

- **Where (source-verified):** `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertInfoNetworkExtendedState` (`:583-617`) checks subscriptions, last-forecast date and advice reads, but never `info.sensors`. `assertSensors` (`:85-109`) validates only `state.sensors` (called at `:72`).
- **Why it matters:** installed-record corruption (duplicate ids, unknown sensorId, field-scope drift, inverted expiry) would reach `activeSensors`/NAV without an invariant sweep.
- **Exact fix:** extend `assertInfoNetworkExtendedState` to validate `info.sensors`: bounded (≤40), unique non-empty `id`, known `sensorId` via `publishedSensorNoiseMultiplier !== undefined`, `fieldId` present for field-scoped devices, inclusive `expiresYearIndex/expiresDay`, and `0 < noiseMultiplier <= 1`.
- **Positive regression:** a normal install passes the next invariant sweep; `get_sensors` still lists one active gauge.
- **Negative regression:** a hand-injected duplicate id or unknown sensorId throws a typed invariant error before NAV instead of being counted in `sensorCapitalCents`.

### F-07 (Low, historical RG-10) — economic result not demonstrated

- **Where (source-verified):** no fixed-seed dispatcher probe was performed (operator authorization absent). Source proves technical repeatability (duplicate guard, 40-active cap, 1,825-day lifetime, once-only ledger/NAV) but not that the 18,000¢ + 1 owner-hour cost pays back in a 365-day run.
- **Why it matters:** "economical" is a separate required result; it cannot be inferred from a band reduction or from seed-1/generic profitability.
- **Exact fix:** with explicit operator authorization, run an authorized fixed-seed 365-day dispatcher probe: buy the gauge on a real field, scout pest/weed, schedule irrigation, and compare terminal NAV and cash against a no-gauge control on the same seed; record code, result and NAV delta. No code change is implied unless the delta is non-positive.
- **Positive regression:** the treatment run reaches terminal state with no harness error and a disclosed NAV/cash delta attributable to sharper decisions.
- **Negative regression:** a control run with no gauge shows no gauge expense/no sensor capital and the published baseline noise; the two runs share the same seed and ruleset.

## Resolved since prior audit

Evidence: **source-verified** current code; **historical** labels refer to the matching audit (`core_plans/_work/findings_index.jsonl` RG-01..RG-10) and the thin prior report in this folder.

- **RG-03 (40-sensor cap counted expired records) — resolved.** `info-economy.ts:336` builds `activeInstalled = activeSensors(...)` and `:360` checks `activeInstalled.length + quantity > MAX_SENSORS`; comment at `:359` states expired hardware no longer counts.
- **RG-04 (`quantity > 1` bypassed duplicate guard) — resolved.** `info-economy.ts:339-347` adds `|| quantity > 1` to the `DUPLICATE_SENSOR` condition before the install loop at `:385`.
- **Field existence before cash / unique install id — resolved.** `info-economy.ts:316-327` validates the field id before `payCash` at `:393`; `:387` derives a length-based monotonically increasing id.
- **RG-01's separate 0.92 irrigation constant — resolved.** `sensor-irrigation.ts:215` uses `publishedSensorNoiseMultiplier(sensor.sensorId)`; no 0.92 remains in the sensor/advice path. The broader three-authority divergence remains open as F-01.
- **Residual uses the installed public kind — resolved.** `sensorResidualCents:272-284` maps both `field_sensor` and `soil_moisture` to `rain_gauge` (18,000¢), matching `toSensorState:29-38`.
- **Prior thin report's F-01 ("field sensors lower moisture-scouting noise") — partially resolved.** The live paid tool `scout_field_visit:681-685` now excludes `field_sensor` from moisture; the remaining divergence is tracked as F-01 above.
- **RG-07 (a read advertised accuracy/outage it did not return) — resolved.** `get_sensors:434-462` no longer advertises `accuracy`/`outage`; its per-focus promise is now F-02.
- **RG-08 (owner hours vanished without a wellbeing record) — resolved.** `info-common.ts#addOwnerHours:39-52` writes `extendedSystems.wellbeing.workedHoursToday`.
- **Not re-probed:** no runtime evidence was collected; every "resolved" item above is a static source finding, not a passed test.
