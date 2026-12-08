# Findings and fixes - `market_terminal`

Ranked Critical / High / Medium / Low. No Critical or High finding: the terminal is buyable,
farm-wide, feeds price-advice noise, and is NAV-neutral.

| Id | Severity | Title |
| --- | --- | --- |
| MT-01 | Medium | Expired sensors are never pruned, permanently consuming the 40-slot budget |
| MT-02 | Medium | `state.sensors` never expires, so the terminal's NAV residual persists forever |
| MT-03 | Low | NAV correctness depends on an undocumented `imagery` <-> `market_terminal` remap |
| MT-04 | Low | Handler accepts `sensor`/`sensor_id` aliases the exported schema rejects |
| MT-05 | Low | Terminal reduces noise only for `topic === 'price'`, not other market topics |
| MT-06 | Low | `quantity > 1` bypasses the duplicate-install guard within one call |
| MT-07 | Low | `market_terminal` is absent from the realism sensor catalog |
| MT-08 | Low | Prompt/docs point at `buildDayPrompt` for sensor exposure, which has none |

---

## MT-01 - Expired sensors are never pruned

- Severity: Medium. Evidence class: source-verified.
- Location: `src/farmbench/tools/registry/info-economy.ts:343-349`;
  `src/farmbench/engine/info-sensors.ts:156-169`.
- Why it matters: the `MAX_SENSORS` check counts expired rows, so after 40 lifetime-expired
  purchases `buy_sensor` is permanently `LIMIT_REACHED`.
- Fix: filter with `activeSensors` before the limit check and store only live rows (mirror the
  subscription `retained` pattern, info-economy.ts:480-503).
- Regression scenarios:
  - Positive: 40 expired terminals/devices then one purchase -> succeeds.
  - Negative: 40 active devices then one purchase -> `LIMIT_REACHED`.
- Re-verified: the `MAX_SENSORS` check counts `(info.sensors ?? []).length` without the expiry filter (`info-economy.ts:343-349`), while expiry is only inspected by `activeSensors` (`info-sensors.ts:156-169`) (source-verified).
- Fix collision: WST-13/RG-11 fix the un-expiring `state.sensors` mirror; this one fixes the `info.sensors` budget. Land both in the shared sensor owner with one expiry predicate.

## MT-02 - `state.sensors` never expires

- Severity: Medium. Evidence class: source-verified.
- Location: `src/farmbench/tools/registry/info-records.ts:39-50`;
  `src/farmbench/engine/scoring.ts:231-239`.
- Why it matters: the terminal's residual (12000) is counted in NAV forever because
  `SensorState.active` is set true at install and never cleared, even after `lifetimeDays`.
- Fix: carry expiry into `SensorState` and derive `active` at Night/valuation.
- Regression scenarios:
  - Positive: after 1825 days the terminal's NAV contribution is 0.
  - Negative: the day after purchase it is still 12000.
- Re-verified: `toSensorState` `info-records.ts:39-50` (`active: true`), `sensorCapitalCents` `scoring.ts:234-240` (line moved from `231-239`) (source-verified).
- Fix collision: same root cause as WST-13 and RG-11; one fix in the shared sensor owner.

## MT-03 - Fragile residual remap

- Severity: Low. Evidence class: source-verified.
- Location: `src/farmbench/tools/registry/info-records.ts:34-35` (market_terminal -> `imagery`)
  and `src/farmbench/engine/info-sensors.ts:261` (`imagery` -> `market_terminal`).
- Why it matters: NAV only prices the terminal because two distant string maps happen to invert
  each other; any new sensor mapped to `imagery` (or a renamed kind) silently changes its value.
- Fix: give `SensorState` a stable `sensorId`-based residual lookup
  (`sensorResidualCents(sensor.sensorId)`) and keep `kind` for behaviour only.
- Regression scenarios:
  - Positive: a second `imagery`-kind device cannot inherit the terminal's 12000 residual.
  - Negative: the terminal still scores 12000.
- Re-verified: `info-records.ts:34-35` maps `market_terminal` to public kind `imagery`; `sensorResidualCents` maps `imagery` back to `market_terminal` (`info-sensors.ts:254-266`, line `261`) (source-verified). The fix is valid: key residual off `sensor.sensorId` (persisted at `info-records.ts:41`).

## MT-04 - Alias drift

- Severity: Low. Evidence class: source-verified.
- Location: `src/farmbench/tools/registry/info-economy.ts:281` versus
  `src/farmbench/tools/registry-types.ts:287-356` and input-schema-fallbacks.json tools.buy_sensor.
- Why it matters: `sensor`/`sensor_id` are read by the handler but rejected by dispatch.
- Fix: add `sensor_id: 'sensorId'` to the alias table and fallback keys, or drop the reads.
- Regression scenarios:
  - Positive: `buy_sensor({ sensor_id: 'market_terminal' })` succeeds.
  - Negative: `buy_sensor({ sensorId: 'nope' })` returns `UNKNOWN_ID`.
- Re-verified: `info-economy.ts:281` reads `sensor`, `sensor_id` or `sensorId`; `TOOL_ARG_ALIASES` (`registry-types.ts:274-351`) has no `sensor`/`sensor_id` key (source-verified).
- Fix collision: same alias gap as WST-15 and RG-14; fix the alias table once.

## MT-05 - Price-topic-only benefit

- Severity: Low. Evidence class: source-verified.
- Location: `src/farmbench/tools/registry/info-advice.ts:543-548`.
- Why it matters: `marketSensorMultiplier` is applied only when `topic === 'price'`; `basis`,
  `hta`, `options` and `supply_shock` are also market reads but get fidelity 1, so the terminal's
  advertised "price-advice" benefit is narrower than the market-topic family.
- Fix: apply the terminal multiplier to every `isAdviceTopic(topic)` market read (or document the
  price-only scope in the catalog description).
- Regression scenarios:
  - Positive: a `basis` read with a terminal shows `marketSensorMultiplier < 1`.
  - Negative: a `weather` read is unaffected by the terminal.
- Re-verified: `info-advice.ts:543-548` applies `weatherSensorMultiplier` for weather and `marketSensorMultiplier` only when `topic === 'price'`, otherwise 1 (source-verified).

## MT-06 - `quantity > 1` bypass

- Severity: Low. Evidence class: source-verified.
- Location: `src/farmbench/tools/registry/info-economy.ts:329-342` versus `:367-374`.
- Why it matters: one call can install two farm-wide terminals; noise does not stack
  (info-sensors.ts:196-199) but slots and NAV rows double.
- Fix: reject `quantity > 1` for farm-wide or duplicate-checked kinds.
- Regression scenarios:
  - Positive: `quantity: 2` with a terminal already installed -> `DUPLICATE_SENSOR`.
  - Negative: a first `quantity: 1` still succeeds.
- Re-verified: one duplicate guard (`info-economy.ts:329-342`) then the `Array.from({length: quantity})` install loop (`:367-374`); `sensorNoiseMultiplier` dedupes (`info-sensors.ts:196-199`), `moistureNoiseMultiplier` does not (`sensor-irrigation.ts:162-193`) (source-verified).
- Fix collision: same root cause as WST-14 and RG-12; one fix, one test.

## MT-07 - Missing from realism catalog

- Severity: Low. Evidence class: source-verified.
- Location: `src/farmbench/catalog/data/sensors/sensors.json` (no `market_terminal`) versus
  `src/farmbench/engine/info-sensors.ts:83-94`; doc authority `lat.md/catalog-domains.md:41`.
- Why it matters: two catalogs disagree on membership and price, confusing agents reading the
  public catalog API.
- Fix: derive `SENSOR_CATALOG` from `loadSensorCatalog()` or delete the JSON catalog.
- Regression scenarios:
  - Positive: every engine sensor id exists in the realism catalog with the same price.
  - Negative: an unknown id is still rejected.
- Re-verified: `src/farmbench/catalog/data/sensors/sensors.json` contains only `soil_moisture_probe`, `farm_weather_station` and `yield_monitor`; it also disagrees on prices (e.g. weather station 180000 vs 65000 in `SENSOR_CATALOG`, `info-sensors.ts:72-82`). `loadSensorCatalog` has no consumer in `src/farmbench` (only `api-manifest.json:704`) (source-verified).

## MT-08 - Stale `buildDayPrompt` reference

- Severity: Low. Evidence class: source-verified.
- Location: `src/farmbench/providers/prompt.ts:492-...` (no sensor/subscription reference).
- Why it matters: the prompt package claims the sensor view reaches the agent through
  `buildDayPrompt`; in current source it reaches the agent through the tool surface
  (`get_sensors`, `get_advice`). Stale reference, not a behaviour bug.
- Fix: update `lat.md`/prompt references to name the tool surface.
- Regression scenarios:
  - Positive: a doc grep for `buildDayPrompt` + sensor returns no claim.
  - Negative: `get_sensors` still returns the catalogue.
- Re-verified: `buildDayPrompt` is defined at `providers/prompt.ts:492` and the file contains no sensor reference; the sensor view reaches the agent through `get_sensors`/`get_advice` (source-verified).

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| MT-01 | **Confirmed** - `info-economy.ts:343-349`, `info-sensors.ts:156-169`. |
| MT-02 | **Confirmed** - `scoring.ts:234-240` (line range corrected); same root cause as WST-13/RG-11. |
| MT-03 | **Confirmed** - `info-records.ts:34-35`, `info-sensors.ts:261`. |
| MT-04 | **Confirmed** - same alias gap as WST-15/RG-14. |
| MT-05 | **Confirmed** - `info-advice.ts:543-548`. |
| MT-06 | **Confirmed** - same root cause as WST-14/RG-12. |
| MT-07 | **Confirmed** - catalog also disagrees on prices; `loadSensorCatalog` has no engine consumer. |
| MT-08 | **Confirmed** - `providers/prompt.ts:492` has no sensor reference. |

Counts: confirmed 8 · corrected 0 · invalidated 0 · new 0. Runtime not re-probed; all dispositions
are source-verified.
