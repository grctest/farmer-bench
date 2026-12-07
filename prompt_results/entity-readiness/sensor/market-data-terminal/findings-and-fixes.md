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

## MT-04 - Alias drift

- Severity: Low. Evidence class: source-verified.
- Location: `src/farmbench/tools/registry/info-economy.ts:281` versus
  `src/farmbench/tools/registry-types.ts:287-356` and input-schema-fallbacks.json tools.buy_sensor.
- Why it matters: `sensor`/`sensor_id` are read by the handler but rejected by dispatch.
- Fix: add `sensor_id: 'sensorId'` to the alias table and fallback keys, or drop the reads.
- Regression scenarios:
  - Positive: `buy_sensor({ sensor_id: 'market_terminal' })` succeeds.
  - Negative: `buy_sensor({ sensorId: 'nope' })` returns `UNKNOWN_ID`.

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

## MT-06 - `quantity > 1` bypass

- Severity: Low. Evidence class: source-verified.
- Location: `src/farmbench/tools/registry/info-economy.ts:329-342` versus `:367-374`.
- Why it matters: one call can install two farm-wide terminals; noise does not stack
  (info-sensors.ts:196-199) but slots and NAV rows double.
- Fix: reject `quantity > 1` for farm-wide or duplicate-checked kinds.
- Regression scenarios:
  - Positive: `quantity: 2` with a terminal already installed -> `DUPLICATE_SENSOR`.
  - Negative: a first `quantity: 1` still succeeds.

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
