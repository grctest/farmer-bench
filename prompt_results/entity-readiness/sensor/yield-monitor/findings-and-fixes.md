# Findings and fixes - `yield_monitor`

Ranked Critical / High / Medium / Low. No Critical or High finding: the acquire -> install ->
observe -> decide -> settle loop is wired, and the purchase is NAV-neutral.

| Id | Severity | Title |
| --- | --- | --- |
| YM-01 | Medium | Expired sensors are never pruned, permanently consuming the 40-slot budget |
| YM-02 | Medium | `state.sensors` never expires: stale NAV residual and stale irrigation input |
| YM-03 | Low | Two sensor catalog authorities disagree on price and membership |
| YM-04 | Low | Handler accepts `sensor`/`sensor_id` aliases the exported schema rejects |
| YM-05 | Low | Scouting moisture sensor-kind list diverges between two call sites |
| YM-06 | Low | `quantity > 1` bypasses the duplicate-install guard within one call |

---

## YM-01 - Expired sensors are never pruned

- Severity: Medium. Evidence class: source-verified.
- Location: `src/farmbench/tools/registry/info-economy.ts:343-349` (`MAX_SENSORS` check),
  `src/farmbench/engine/info-sensors.ts:156-169` (`activeSensors` filters but keeps rows).
- Why it matters: `buy_sensor` checks `(info.sensors ?? []).length + quantity > MAX_SENSORS`
  against the raw array. Expired devices are filtered for benefit but never removed, so after 40
  lifetime-expired purchases every further `buy_sensor` returns `LIMIT_REACHED` permanently. The
  agent has no in-loop way to reclaim the slot; `get_sensors` shows them as `expired` but offers
  no removal tool.
- Fix: prune in the handler before the limit check, e.g.
  `const live = activeSensors(info.sensors, current)` and use `live.length` for the limit and
  `[...live, ...installed]` for the write (mirror the subscription `retained` pattern at
  info-economy.ts:480-503). Optionally add a Night prune in the info-network maintenance job.
- Regression scenarios:
  - Positive: install 40 sensors, advance past all lifetimes, buy a 41st -> succeeds and the
    expired rows are dropped.
  - Negative: with 40 active (unexpired) sensors, buy a 41st -> still `LIMIT_REACHED`.

## YM-02 - `state.sensors` never expires

- Severity: Medium. Evidence class: source-verified.
- Location: `src/farmbench/tools/registry/info-records.ts:39-50` (`toSensorState`, `active: true`),
  `src/farmbench/engine/scoring.ts:231-239` (`sensorCapitalCents` keys only on `active`),
  `src/farmbench/engine/sensor-irrigation.ts:169` (`sensor.active !== true` guard).
- Why it matters: the canonical `SensorState` mirror written at purchase has no expiry date and is
  never deactivated, so (a) NAV keeps counting the device's residual forever, and (b) moisture
  advice keeps using a device whose `infoNetwork` twin has expired. `info.sensors` is the only
  array that knows about `expiresYearIndex/expiresDay`.
- Fix: add `expiresYearIndex`/`expiresDay` to `SensorState`, populate them in `toSensorState`
  from the `InstalledSensor`, and set `active` from `infoNotExpired` at Night (or in
  `sensorCapitalCents`/`moistureNoiseMultiplier`). Keep one expiry authority.
- Regression scenarios:
  - Positive: buy a monitor, advance past `lifetimeDays`, NAV residual drops to 0 and the
    irrigation advice stops using it.
  - Negative: buy a monitor, advance one day, residual and irrigation use are unchanged.

## YM-03 - Two sensor catalog authorities

- Severity: Low. Evidence class: source-verified.
- Location: `src/farmbench/engine/info-sensors.ts:34-95` (`SENSOR_CATALOG`) versus
  `src/farmbench/catalog/data/sensors/sensors.json` loaded by
  `src/farmbench/catalog/sensors.ts:9-16`; documentation points to the loader at
  `lat.md/catalog-domains.md:41`.
- Why it matters: the purchase path uses the hard-coded engine catalog (`yield_monitor` 42000
  cents, `market_terminal` present) while the realism catalog says `yield_monitor` 220000 cents
  and has no `market_terminal`. An agent or doc reader gets contradictory prices and membership.
- Fix: make `SENSOR_CATALOG` derive from `loadSensorCatalog()` (or delete the JSON catalog and
  point the doc at `info-sensors.ts`). Keep a single price authority.
- Regression scenarios:
  - Positive: `get_sensors` catalogue price equals the realism catalog price for every shared id.
  - Negative: a forged price in `buy_sensor` args is still ignored.

## YM-04 - Alias drift on `buy_sensor`

- Severity: Low. Evidence class: source-verified.
- Location: `src/farmbench/tools/registry/info-economy.ts:281` (`stringArgAny(...,'sensorId','sensor','sensor_id')`)
  versus `src/farmbench/tools/registry-types.ts:287-356` (`TOOL_ARG_ALIASES`, no sensor entry) and
  the exported fallback keys for `buy_sensor`.
- Why it matters: `sensor` and `sensor_id` are advertised by the handler but rejected by the
  closed dispatch schema, so an agent following the alias convention gets `VALIDATION_ERROR`.
- Fix: add `sensor_id: 'sensorId'` (and decide on `sensor`) to `TOOL_ARG_ALIASES` and the fallback
  key set, or delete the unused alias reads.
- Regression scenarios:
  - Positive: `buy_sensor({ sensor_id: 'yield_monitor', field_id: F })` succeeds.
  - Negative: `buy_sensor({ sensorId: 'no_such_sensor' })` still returns `UNKNOWN_ID`.

## YM-05 - Divergent scouting moisture kinds

- Severity: Low. Evidence class: source-verified.
- Location: `src/farmbench/tools/registry/info-economy.ts:646-648` versus
  `src/farmbench/engine/info-sensors.ts:209-211` (`sensorKindsForFocus`).
- Why it matters: two scouting code paths disagree on whether a field sensor improves moisture
  scouting, so the same monitor changes noise under `field-work.ts:830` but not under
  `scout_field_visit`.
- Fix: have `scout_field_visit` call `scoutingSensorMultiplier(info.sensors, focus, field.id, current)`
  instead of re-listing kinds.
- Regression scenarios:
  - Positive: a yield monitor on the field yields the same moisture noise multiplier in both paths.
  - Negative: a nutrient focus is unaffected by a weather station in both paths.

## YM-06 - `quantity > 1` bypasses duplicate guard

- Severity: Low. Evidence class: source-verified.
- Location: `src/farmbench/tools/registry/info-economy.ts:329-342` (single check) versus
  `:367-374` (install loop over `quantity`).
- Why it matters: one call with `quantity: 2` installs two identical field monitors. Noise does
  not stack (info-sensors.ts:192-199) but slots and NAV rows are doubled.
- Fix: reject `quantity > 1` for field-bound kinds, or check duplicates against the in-call
  planned installs as well.
- Regression scenarios:
  - Positive: `quantity: 2` on an already-installed monitor field returns `DUPLICATE_SENSOR`.
  - Negative: `quantity: 2` on two distinct fields still installs two.
