# Findings and fixes

Nine findings: **0 Critical · 0 High · 4 Medium · 5 Low**. Every entry names an exact source symbol
and a positive and negative regression scenario. No source, test, catalog, config or `lat.md` file
was modified by this audit.

## MT-01 (Medium) — A field-bound farm-wide terminal is silently dead and blocks replacement

- Evidence: `buy_sensor` accepts `fieldId` for a farm-wide device (`info-economy.ts:305-329`,
  `373`); `marketSensorMultiplier` passes `fieldId: null` (`info-sensors.ts:242-247`) and
  `sensorNoiseMultiplier` skips records with a non-null fieldId (`info-sensors.ts:195`);
  `duplicateActiveSensor` matches any farm-wide record regardless of field
  (`info-sensors.ts:180`), so a replacement purchase returns `DUPLICATE_SENSOR`
  (`info-economy.ts:330-343`) until the record expires (1,825 days).
- Impact: 12,000¢ buys a terminal that never reduces market noise, and the mistake cannot be
  corrected except by waiting out its life.
- Fix: in `buy_sensor`, reject or ignore `fieldId` when `sensor.coverageAcres === null` (bind
  farm-wide devices to `null`); optionally refine `duplicateActiveSensor` so a farm-wide record only
  blocks another farm-wide record when both are unbound.
- Positive regression: `buy_sensor {sensorId:'market_terminal', fieldId:F}` either returns
  `VALIDATION_ERROR` or installs with `fieldId: null`, and `marketSensorMultiplier` reports 0.7.
- Negative regression: a second `buy_sensor {sensorId:'market_terminal'}` still returns
  `DUPLICATE_SENSOR` with unchanged state.

## MT-02 (Medium) — Lifetime `MAX_SENSORS` cap over unpruned expired records

- Evidence: `MAX_SENSORS = 40` (`info-economy.ts:111`, `344-350`); no pruning; no sensor disposal
  tool (`sellAutomationAsset` is automation-only, `automation-assets.ts`).
- Fix: count only `activeSensors(info.sensors, current)` for the cap, or prune expired records.
- Positive regression: with 40 expired terminals a new purchase succeeds.
- Negative regression: with 40 active terminals it still returns `LIMIT_REACHED`.

## MT-03 (Medium) — `quantity > 1` bypasses the duplicate guard

- Evidence: `duplicateActiveSensor` once before the quantity loop (`info-economy.ts:330-343`,
  `369-376`); dedupe at `info-sensors.ts:196-199`.
- Fix: re-check per unit or cap farm-wide devices at one per call.
- Positive regression: `quantity: 2` is rejected or installs one effective unit.
- Negative regression: two different farm-wide sensor ids still install both.

## MT-04 (Medium) — Bundled catalog omits the terminal and disagrees on prices

- Evidence: `catalog/data/sensors/sensors.json` (exported by `public/catalog.ts:133`) lacks
  `market_terminal` and prices other devices differently from `SENSOR_CATALOG`
  (`info-sensors.ts:34-95`). Shared root cause with rain-gauge RG-06.
- Fix: regenerate the bundled JSON from `SENSOR_CATALOG` or label it non-settlement reference data.
- Positive regression: every engine catalog id exists in the bundled catalog with equal price.
- Negative regression: invalid bundled rows still fail `parseSensorCatalog`.

## MT-05 (Low) — `info.sensors` outside invariant coverage

- Evidence: `assertInfoNetworkExtendedState` validates subscriptions/advice reads only
  (`invariants-sensing-marketing-water.ts:579-620`); `assertSensors` covers `state.sensors` only
  (`84-126`).
- Fix: validate `info.sensors` in the network invariant.
- Positive regression: a duplicate `info.sensors` id fails fast.
- Negative regression: a valid terminal install passes.

## MT-06 (Low) — Owner hours vanish without a wellbeing record

- Evidence: `addOwnerHours` no-ops when wellbeing is missing (`info-common.ts:39-51`); the handler
  reports hours anyway (`info-economy.ts:402`).
- Fix: create the wellbeing record or return `NO_OPERATOR`.
- Positive regression: hours are recorded in a save without wellbeing.
- Negative regression: the 16-hour cap still blocks.

## MT-07 (Low) — `marketSensorMultiplier` result key is published for every topic

- Evidence: `info-advice.ts:773` includes the key unconditionally; for weather reads it carries the
  weather-station multiplier and for other topics 1 (`info-advice.ts:543-549`).
- Fix: rename to `sensorMultiplier` (or emit `marketSensorMultiplier` only when
  `topic === 'price'`).
- Positive regression: a price read with a terminal reports 0.7 under the market key; a weather read
  reports the weather multiplier under its own key.
- Negative regression: no terminal → price read reports 1.

## MT-08 (Low) — Handler aliases rejected at the boundary

- Evidence: `stringArgAny(input,'sensorId','sensor','sensor_id')` (`info-economy.ts:282`) vs no
  sensor entry in `TOOL_ARG_ALIASES` and a schema declaring only `sensorId`.
- Fix: add `sensor_id: 'sensorId'` to `TOOL_ARG_ALIASES` or drop the aliases.
- Positive regression: `sensor_id` behaves like `sensorId`.
- Negative regression: an unknown `sensor_id` still returns `UNKNOWN_ID`.

## MT-09 (Low) — Economic result not demonstrated

- Evidence: forced sensor haircut 0.5 (`scoring.ts:1097`) ⇒ −6,000¢ forced NAV at purchase; book
  basis neutral (`scoring.ts:385-407`, `918-940`).
- Fix (evidence, not code): a fixed-seed artifact comparing advice-led sale prices with and without
  the terminal.
- Positive regression: same-seed runs show a higher realized price with the terminal on advice-led
  sales.
- Negative regression: runs without advice-led sales show identical profit.

## Cross-entity note

MT-02..MT-06 and MT-08 share root causes with the rain-gauge and yield-monitor audits (RG-03, RG-04,
RG-05, RG-06, RG-08, RG-09 / YM-03..YM-08) in the shared sensor owner; fix once there. MT-01, MT-07
and MT-09 are terminal-specific.
