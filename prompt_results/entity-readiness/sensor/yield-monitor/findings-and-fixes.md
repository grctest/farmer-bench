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
- Re-verified: `MAX_SENSORS = 40` (`info-economy.ts:111`), raw-array check `:343-349`, expiry filter only in `activeSensors` (source-verified).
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
  `src/farmbench/engine/scoring.ts:234-240` (`sensorCapitalCents` keys only on `active`),
  `src/farmbench/engine/sensor-irrigation.ts:169` (`sensor.active !== true` guard).
- Re-verified: `active: true` at `info-records.ts:49`; `sensorCapitalCents` `scoring.ts:234-240`; `moistureNoiseMultiplier` guard `sensor-irrigation.ts:169` (source-verified; the prior `scoring.ts:231-239` citation was three lines stale).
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
- Re-verified: `sensors.json` prices `yield_monitor` at 220,000¢, `soil_moisture_probe` at 45,000¢ and omits `market_terminal`, while `SENSOR_CATALOG` has 42,000¢ / 24,000¢ / 12,000¢ (source-verified). `loadSensorCatalog` is exported from the public catalog barrel (`public/catalog.ts:133`) but has no engine caller.
- Why it matters: the purchase path uses the hard-coded engine catalog (`yield_monitor` 42000
  cents, `market_terminal` present) while the realism catalog says `yield_monitor` 220000 cents
  and has no `market_terminal`. An agent or doc reader gets contradictory prices and membership.
- Fix: make `SENSOR_CATALOG` derive from `loadSensorCatalog()` (or delete the JSON catalog and
  point the doc at `info-sensors.ts`). Keep a single price authority.
- Improved fix: deriving `SENSOR_CATALOG` from `loadSensorCatalog()` would change the engine schema
  (the JSON uses different kinds, install days, accuracy/noise percentages and no `installOwnerHours`),
  so it would regress `createInstalledSensor`, `toSensorState` and the noise math. Prefer deleting
  `sensors.json`/`loadSensorCatalog` (or labelling it realism-only and removing it from the public
  catalog barrel), leaving `info-sensors.ts#SENSOR_CATALOG` as the single purchase authority.
- Regression scenarios:
  - Positive: `get_sensors` catalogue price equals the realism catalog price for every shared id.
  - Negative: a forged price in `buy_sensor` args is still ignored.

## YM-04 - Alias drift on `buy_sensor` (corrected: certain for `sensor`, not `sensor_id`)

- Severity: Low. Evidence class: source-verified.
- Location: `src/farmbench/tools/registry/info-economy.ts:281` (`stringArgAny(...,'sensorId','sensor','sensor_id')`)
  versus `src/farmbench/tools/registry-types.ts:274-351` (`TOOL_ARG_ALIASES`, no explicit `sensor`/`sensor_id` entry)
  and the exported fallback keys for `buy_sensor`.
- Correction: `normalizeToolArgKeys` runs before schema validation (`runner/tool-validation.ts:110`) and mirrors
  snake_case keys from `GENERATED_TOOL_ARG_ALIASES`, which is built from every fallback key
  (`registry-types.ts:251-262`). Because `buy_sensor`'s fallback admits `sensorId` (stage 1), `sensor_id` is
  mirrored to `sensorId` and is not certainly rejected. `sensor` has no generated alias and is the certain gap.
- Why it matters: `sensor` is advertised by the handler but rejected by the closed dispatch schema, so an agent
  following the alias convention gets `VALIDATION_ERROR`.
- Fix: add `sensor_id: 'sensorId'` (and decide on `sensor`) to `TOOL_ARG_ALIASES` and the fallback
  key set, or delete the unused alias reads.
- Improved fix: `sensor_id` is already mirrored by `GENERATED_TOOL_ARG_ALIASES`; the missing piece is
  `sensor`. Add `sensor: 'sensorId'` (and, if kept, `buy_sensor` to `CROSSFIX_HANDLER_ARG_KEYS`) or
  reduce the handler to `stringArg(input, 'sensorId')`.
- Regression scenarios:
  - Positive: `buy_sensor({ sensor: 'yield_monitor', field_id: F })` succeeds.
  - Negative: `buy_sensor({ sensorId: 'no_such_sensor' })` still returns `UNKNOWN_ID`.

## YM-05 - Divergent scouting moisture kinds

- Severity: Low. Evidence class: source-verified.
- Location: `src/farmbench/tools/registry/info-economy.ts:646-648` versus
  `src/farmbench/engine/info-sensors.ts:209-211` (`sensorKindsForFocus`).
- Re-verified: `scout_field_visit` hand-lists `['weather_station','soil_probe']` for moisture (`info-economy.ts:646-648`) while `sensorKindsForFocus('moisture')` adds `field_sensor` (`info-sensors.ts:209-211`) (source-verified).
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
- Re-verified: single `duplicateActiveSensor` check `:329-342`, then `Array.from({ length: quantity })` `:367-374` (source-verified).
- Why it matters: one call with `quantity: 2` installs two identical field monitors. Noise does
  not stack (info-sensors.ts:192-199) but slots and NAV rows are doubled.
- Fix: reject `quantity > 1` for field-bound kinds, or check duplicates against the in-call
  planned installs as well.
- Regression scenarios:
  - Positive: `quantity: 2` on an already-installed monitor field returns `DUPLICATE_SENSOR`.
  - Negative: `quantity: 2` on two distinct fields still installs two.

## New findings (enhancement pass)

None. No additional source-verified defect was established beyond YM-01..YM-06.

## Enhancement pass summary

| ID | Disposition |
|---|---|
| YM-01 | Confirmed (Medium) |
| YM-02 | Confirmed (Medium); `scoring.ts` line refs refreshed |
| YM-03 | Confirmed (Low); fix improved (do not derive `SENSOR_CATALOG` from the realism JSON) |
| YM-04 | Corrected (Low): certain only for `sensor`; `sensor_id` is normalized before validation |
| YM-05 | Confirmed (Low) |
| YM-06 | Confirmed (Low) |

Enhanced counts: **0 Critical · 0 High · 2 Medium · 4 Low** (confirmed 5 / corrected 1 / invalidated 0 / new 0).
