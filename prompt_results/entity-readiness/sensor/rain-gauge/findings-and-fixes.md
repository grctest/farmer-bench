# Findings and fixes

Ten findings: **0 Critical · 0 High · 5 Medium · 5 Low**. Every entry names an exact source symbol
and a positive and negative regression scenario. No source, test, catalog, config or `lat.md` file
was modified by this audit.

Severity key: Critical = core-loop blocker/state corruption/money mint; High = advertised capability
dead, materially misleading or economically exploitable; Medium = partial mechanic, hidden state or
material agent friction; Low = localized schema/document/helper drift.

## RG-01 (Medium) — Moisture scope has three disagreeing authorities

- Evidence: `sensorKindsForFocus('moisture')` includes `field_sensor` (`info-sensors.ts:209-211`);
  `scout_field_visit`'s inline selector excludes it for moisture (`info-economy.ts:648-652`);
  `toSensorState` maps `rain_gauge → 'soil_moisture'` (`info-records.ts:36-38`) and
  `moistureNoiseMultiplier` accepts `soil_moisture` (`sensor-irrigation.ts:171-176`).
- Impact: the same purchased gauge sharpens moisture scouting in one path, not in another, and
  sharpens irrigation advice through a hidden kind alias. The entity contract says the gauge covers
  pest/weed/stand but not moisture.
- Fix: make one authority. In `scout_field_visit` call
  `sensorKindsForFocus(focus)` instead of the inline ternary; decide in `sensorKindsForFocus` whether
  `field_sensor` belongs to `moisture`; if not, remove it there and give the rain gauge a distinct
  `SensorState.kind` (e.g. a rainfall kind) or exclude `soil_moisture` in
  `moistureNoiseMultiplier`/`RECALIBRABLE_SENSOR_KINDS` for gauge-derived records.
- Positive regression: with one gauge installed, `scout_field_visit(focus:'moisture')` and the
  irrigation advice agree on whether the gauge reduced noise (both report the same multiplier).
- Negative regression: installing only a rain gauge must not change `weatherSensorMultiplier`
  (weather truth), and `get_sensors` must still report the gauge as active.

## RG-02 (Medium) — `get_sensors` advertises a per-focus multiplier it never returns

- Evidence: description at `info-economy.ts:418-419` promises "the current observation-noise
  multiplier by focus"; the returned data at `info-economy.ts:425-445` has no such field.
- Impact: an agent cannot observe the band it paid for; it must buy a scouting visit.
- Fix: in the `get_sensors` handler compute
  `Object.fromEntries(['pest','weed','nutrient','moisture','stand'].map(f => [f, scoutingSensorMultiplier(info.sensors, f, fieldId, current)]))`
  (a per-field object when `fieldId` is supplied) or delete the promise from the description.
- Positive regression: `get_sensors` output contains a `focusNoiseMultipliers` key whose values are
  ≤ 1 and equal `sensorKindsForFocus`-derived products for installed sensors.
- Negative regression: with no sensors installed every focus multiplier is exactly 1.

## RG-03 (Medium) — The 40-sensor cap is a lifetime cap over unpruned expired records

- Evidence: `MAX_SENSORS = 40` (`info-economy.ts:111`); the check counts `info.sensors` including
  expired entries (`344-350`); `activeSensors` filters for use but nothing removes records
  (`info-sensors.ts:156-169`); there is no sensor disposal tool (`sellAutomationAsset` covers only
  automation, `automation-assets.ts`).
- Impact: after 40 lifetime purchases every `buy_sensor` returns `LIMIT_REACHED` even when all
  devices have expired; a long run permanently loses the sensor market.
- Fix: count only `activeSensors(info.sensors, current)` for the cap (or prune expired records in the
  handler before the check), and optionally add a disposal action.
- Positive regression: with 40 expired gauges, a new `buy_sensor` succeeds while
  `installedSensorCount` stays bounded.
- Negative regression: with 40 active gauges, `buy_sensor` still returns `LIMIT_REACHED` and state is
  unchanged.

## RG-04 (Medium) — `quantity > 1` bypasses the duplicate-sensor guard

- Evidence: `duplicateActiveSensor` is called once (`info-economy.ts:330-343`) before the loop that
  creates `quantity` records (`369-376`).
- Impact: two identical active gauges can be installed on the same field in one call, consuming cash,
  owner hours and NAV capacity for a second unit that adds no precision (the `seen` set in
  `sensorNoiseMultiplier:192-200` dedupes by sensorId+field).
- Fix: check duplicates per unit (e.g. reject when `quantity > 1` for field devices already present,
  or run `duplicateActiveSensor` inside the loop against the growing array).
- Positive regression: `buy_sensor {sensorId:'rain_gauge', fieldId:F, quantity:2}` returns
  `DUPLICATE_SENSOR` (or installs one and reports the rest) and cash moves at most once per unit.
- Negative regression: `quantity: 2` on two distinct fields still installs two records.

## RG-05 (Low) — Handler aliases `sensor`/`sensor_id` are rejected at the boundary

- Evidence: handler reads `stringArgAny(input,'sensorId','sensor','sensor_id')`
  (`info-economy.ts:282`); `TOOL_ARG_ALIASES` has no sensor entry (`registry-types.ts`); the
  generated schema declares only `sensorId` (`input-schema-fallbacks.json` `tools.buy_sensor`).
- Impact: a caller using a documented handler alias gets `VALIDATION_ERROR` with `unsupportedArgs`.
- Fix: add `sensor_id: 'sensorId'` (and `field: 'fieldId'` if intended) to `TOOL_ARG_ALIASES` or drop
  the aliases from the handler.
- Positive regression: `buy_sensor {sensor_id:'rain_gauge', fieldId:F}` behaves exactly like
  `sensorId`.
- Negative regression: `buy_sensor {sensor_id:'nope', fieldId:F}` returns `UNKNOWN_ID`.

## RG-06 (Medium) — Two public sensor catalogs disagree in price and content

- Evidence: bundled `src/farmbench/catalog/data/sensors/sensors.json` has no `rain_gauge` row and
  prices soil moisture probe 45,000¢, weather station 180,000¢, yield monitor 220,000¢; the debited
  authority `SENSOR_CATALOG` prices them 24,000¢, 65,000¢, 42,000¢ (`info-sensors.ts:34-95`). Both
  are exported (`public/catalog.ts:133`; `get_sensors` `catalogAuthority`).
- Impact: an agent reading the public catalog gets a different hardware market than the tool surface.
- Fix: regenerate the bundled JSON from `SENSOR_CATALOG` (or label the bundled catalog explicitly as
  non-settlement reference data and include the rain gauge row with matching prices).
- Positive regression: a test asserts every `SENSOR_CATALOG` id exists in the bundled catalog with
  equal `cost_cents`.
- Negative regression: an unknown id in the bundled catalog still fails `parseSensorCatalog`.

## RG-07 (Low) — `list_sensors` advertises accuracy/outage fields it does not return

- Evidence: description at `info-value.ts:53-54`; the tool spreads `get_sensors`
  (`info-value.ts:46-56`) whose data has no accuracy or outage fields.
- Fix: return the `SensorState` mirror fields (accuracy, outageUntil) from `get_sensors`, or narrow
  the description.
- Positive regression: `list_sensors` output includes `accuracy` and `outageUntil` for a gauge with
  an outage record.
- Negative regression: a healthy gauge reports no outage fields.

## RG-08 (Low) — Owner hours silently vanish without a wellbeing record

- Evidence: `addOwnerHours` returns the state unchanged when `extendedSystems.wellbeing` is
  undefined (`info-common.ts:39-51`); `buy_sensor` reports `ownerHours` regardless
  (`info-economy.ts:402`).
- Fix: create the wellbeing record when absent, or fail `NO_OPERATOR` when the labour ledger cannot
  be updated.
- Positive regression: a save without wellbeing still records `workedHoursToday` after install.
- Negative regression: a save at the 16-hour cap still returns `NO_OPERATOR`.

## RG-09 (Low) — `info.sensors` is outside invariant coverage

- Evidence: `assertInfoNetworkExtendedState` validates subscriptions and advice reads only
  (`invariants-sensing-marketing-water.ts:579-620`); `assertSensors` covers `state.sensors` only
  (`84-126`).
- Fix: validate `info.sensors` (bounded array, unique ids, valid dates, known sensorId) in
  `assertInfoNetworkExtendedState`.
- Positive regression: a corrupted `info.sensors` entry (duplicate id) fails fast at the invariant.
- Negative regression: a valid install of one gauge passes both invariants.

## RG-10 (Low) — Economic result not demonstrated

- Evidence: `FORCED_LIQUIDATION_HAIRCUTS.sensors = 0.5` (`scoring.ts:1097`); purchase 18,000¢ cash
  for a 18,000¢ book / 9,000¢ forced asset (`scoring.ts:385-407`, `918-940`).
- Fix (evidence, not code): a committed fixed-seed artifact comparing treatment outcomes with and
  without the gauge would establish payback; none exists in this folder.
- Positive regression scenario: a 365-day fixed-seed run with a gauge shows a strictly better
  pest-treatment decision count or profit than the same seed without it.
- Negative regression: a run with no scouting visits shows identical profit with and without the
  gauge.

## Cross-entity note

RG-01/RG-02/RG-03/RG-06/RG-09 live in the shared sensor owner (`info-sensors.ts`,
`info-economy.ts`, `info-records.ts`, `sensor-irrigation.ts`, `catalog/data/sensors`), so the same
root causes will reappear in the yield-monitor and market-terminal audits as their own IDs; fix once
in the shared owner.
