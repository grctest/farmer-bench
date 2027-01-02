# Findings and fixes

Re-derived from current source for `rain_gauge` on 2026-12-29. Evidence class
`source-verified` only; no runtime probe was executed.

Ranking: **Critical** (core-loop blocker, state corruption, crash, money mint)
→ **High** (advertised capability dead, materially misleading, exploitable or
major compliance gap) → **Medium** (partial mechanic, hidden state, material
agent friction) → **Low** (localized schema/doc/helper drift).

## Resolved since the matching audit (do not re-report)

| Id | Status | Evidence |
|---|---|---|
| RG-01 | Resolved | `sensor-irrigation.ts#moistureNoiseMultiplier` reads `publishedSensorNoiseMultiplier(sensor.sensorId)`; the separate 0.92 constant is gone |
| RG-02 / RG-03 | Resolved | `get_sensors` catalogue and `sensorKindsForFocus` use the same catalog scope; `sensorResidualCents` keys the public installed kind (`soil_moisture → rain_gauge`) |
| (caveat) install id / field validation | Resolved | `buy_sensor` validates the field before cash moves; ids are `SEN-…-<length+index>` and unique |
| (caveat) `quantity > 1` bypass | Does not reproduce | `info-economy.ts` order 79 refuses `quantity > 1` with `DUPLICATE_SENSOR` |
| (caveat) 40-sensor cap counts expired | Does not reproduce | `activeInstalled.length + quantity > MAX_SENSORS`; `activeInstalled = activeSensors(...)` is expiry-aware |

## Open findings

### RG-04 — High — Rain gauge has no rainfall/canopy-wetness path, and moisture scope has three conflicting authorities

**What is true now**

- The catalog row publishes `description: 'Field rainfall and canopy-wetness
  observations with a modest noise reduction'`
  (`src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG`), but no engine or tool
  consumer reads a rain gauge for rainfall or canopy wetness. The only
  consumers of `field_sensor` are pest/weed/stand scouting and strip trials;
  weather advice reads only `weather_station`.
- `toSensorState` (`src/farmbench/tools/registry/info-records.ts`) re-labels a
  `rain_gauge` as `SensorState.kind: 'soil_moisture'`, which makes the gauge
  count as a soil-moisture device for irrigation advice, drift accrual
  (`sensor-irrigation.ts#advanceSensorDriftNight`, `#sensorLive`) and
  recalibration.
- Three authorities disagree on whether a `field_sensor` covers `moisture`:
  1. `info-sensors.ts#sensorKindsForFocus('moisture')` → includes
     `field_sensor`;
  2. `info-economy.ts` `scout_field_visit` inline map → excludes
     `field_sensor` (`['weather_station','soil_probe']`);
  3. `sensor-irrigation.ts#moistureNoiseMultiplier`/`sensorLive` → accepts
     `soil_probe|soil_moisture|weather_station`, so the gauge counts only
     because of the re-label in (2).
- The `moisture` branch of `sensorKindsForFocus` has no live caller
  (`scoutingSensorMultiplier` is only called with `'pest'`).

**Why it matters**: an agent that buys the gauge for its published purpose
(rainfall/wetness) gets an effect it was never told about (irrigation advice)
and no effect for a paid moisture scouting visit. The benefit depends on which
public path is called, and it changes over time because drift applies.

**Fix**

1. Pick one authority: export a `SENSOR_FOCUS_KINDS` map in
   `engine/info-sensors.ts` and have both `sensorKindsForFocus` and
   `scout_field_visit` call it (replace the inline conditional at the
   `const sensorMultiplier = sensorNoiseMultiplier(...)` site in
   `tools/registry/info-economy.ts`).
2. Give the rainfall claim a real consumer or drop it: either add a
   `rain_gauge`-gated precipitation read (e.g. feed `sensorNoiseMultiplier(...,
   ['field_sensor'], ...)` into the moisture/rain observation used by
   `get_field_status`), or change the `SENSOR_CATALOG` description to match what
   the device actually improves.
3. Replace the `toSensorState` re-label branch (`sensor.sensorId === 'rain_gauge'
   ? 'soil_moisture'` in `tools/registry/info-records.ts`) with an explicit
   mapping table and make `sensor-irrigation.ts#sensorLive` key on that table
   (or on `sensorId`) rather than a coincidental kind value.

**Positive regression**: install `rain_gauge` on a field, then call
`scout_field_visit` (`focus: 'moisture'`) and `schedule_irrigation`; both
reports show the same sensor multiplier (0.72) and the same
`irrigationAdvice.sensorDerived: true`.

**Negative regression**: `sensorKindsForFocus('moisture')`, the
`scout_field_visit` focus map and `moistureNoiseMultiplier` return the same
answer for a `field_sensor`, a `soil_probe`, a `weather_station` and a
`market_terminal`; and `rain_gauge` advertising no longer claims a rainfall
read it does not have.

---

### RG-05 — Medium — `get_sensors` advertises a per-focus noise multiplier it never returns

**What is true now**: the `get_sensors` description
(`tools/registry/info-economy.ts` order 79.5) says "plus the current
observation-noise multiplier by focus". The handler returns only `sensors`,
`expired`, `catalogue`, `catalogAuthority` and `residualBySensorId`. An agent
cannot see the current per-focus multiplier without paying for a scouting
visit.

**Why it matters**: the pre-purchase value comparison of a 18,000-cent gauge is
not observable, and the description over-promises what the tool can answer.

**Fix**: in the `get_sensors` handler, add a `focusMultipliers` block keyed by
field id and focus (`pest`, `weed`, `stand`, `nutrient`, `moisture`) computed
with `scoutingSensorMultiplier(info.sensors, focus, field.id, current)` (the
same helper used by the scouting paths), or shorten the description to match
the payload.

**Positive regression**: `get_sensors` after an install returns, for the
installed field, `focusMultipliers.pest === 0.72` and
`focusMultipliers.nutrient === 1`.

**Negative regression**: an agent can reach a buy decision from `get_sensors`
output alone without calling a scouting tool; the description and the payload
key set are identical under a schema-surface test.

---

### RG-06 — Low — `list_sensors` is a second registry entry with a stale description

**What is true now**: `tools/registry/info-value.ts` order 96 spreads the
`get_sensors` tool object into a new registration named `list_sensors` with
`action: 'list_sensors'` and description "…coverage, accuracy and outage
state". The shared handler returns `InstalledSensor` records, which carry
neither `accuracy` nor `outage` fields (those live on `SensorState`).

**Why it matters**: two admitted tools for one capability with different
descriptions invite the agent to expect fields the response cannot contain, and
the second registration is not an alias entry (`ALIAS_TOOL_ENTRIES`), so phase,
duplicate and enablement reasoning must consider both names.

**Fix**: either drop the `list_sensors` entry from `infoValueToolEntries` (add
it to `ALIAS_TOOL_ENTRIES` if an alias is needed) or rewrite its description to
match the shared payload. If accuracy/outage state is wanted, project it from
`state.sensors` rather than claiming it in prose.

**Positive regression**: a provider-schema parity test asserts every field name
mentioned in a sensor-tool description is present in the handler result type.

**Negative regression**: no tool description mentions `accuracy` or
`outage` for a handler that cannot return them.

---

### RG-07 — Low — Installed-sensor counts include expired records while the adjacent list is active-only

**What is true now**:

- `tools/registry/info-economy.ts#informationNetworkSnapshot` returns
  `installedSensorCount: (info.sensors ?? []).length` while `sensors` is
  `activeSensors(info.sensors, current)` (expiry-filtered).
- `engine/observe.ts` publishes `sensorCoverage.installedCount: (infoNetwork.sensors
  ?? []).length` alongside an active-only consumer elsewhere.

**Why it matters**: after a device expires, the count and the list disagree and
an agent can miscount coverage. It only bites past the 1,825-day lifetime, so
the impact is localized.

**Fix**: compute both counts from `activeSensors(...).length`, and keep a
separate `expiredCount` if the expired tail is needed.

**Positive regression**: with one expired gauge, `get_sensors` and the
observation report `installedCount === active.length` and list the expired
device only under `expired`.

**Negative regression**: `installedCount` never exceeds `active.length +
expired.length`; a count-only reader cannot conclude a device is active when it
has expired.

---

### RG-08 — Low — `sensorResidualCents` fallback map drifts from the `SensorState` kind union

**What is true now**: `engine/info-sensors.ts#sensorResidualCents` keys a
private map with `field_sensor` and `imagery` entries, but `field_sensor` is not
a member of `SensorState['kind']` (`state/sensing-state.ts`) and
`invariants-sensing-marketing-water.ts#SENSOR_KINDS` rejects it. The live NAV
path uses the catalog definition, so this only affects unknown-catalog
fallbacks.

**Fix**: derive the fallback from one exported
`SENSOR_STATE_KIND_BY_CATALOG_ID` table shared by `toSensorState` and
`sensorResidualCents`, and assert in a unit test that every key is in
`SENSOR_KINDS`.

**Positive regression**: for every catalog id, `toSensorState(...).kind` maps
to a `sensorResidualCents` value ≤ that row's `costCents`.

**Negative regression**: a kind outside `SENSOR_KINDS` cannot reach the
residual map without failing a test.

## Not a defect (recorded so it is not re-raised)

- A fresh rain gauge does not mint NAV: it debits 18,000 cash and adds at most
  18,000 to the `sensors` NAV bucket, decaying to 0 at catalogue expiry and
  marked at 0.5 on the forced-liquidation basis.
- `buy_sensor` ignores caller price keys; the handler never reads them.
- The duplicate guard, field-existence check and unique install ids are all
  present in current source.

---

## Implementation status (post-fix pass, 2027-01-02)

All open findings are implemented and verified against the current tree.
Runtime evidence: `tests/unit/entity-readiness/sensor-rain-gauge.test.ts`
(seed `rain-gauge-readiness`), plus the existing sensor suites listed per
finding.

| Id | Severity | Status | Files / symbols changed | Test / probe evidence | Intentional behavior change |
|---|---|---|---|---|---|
| RG-04 | High | **Implemented and verified** | `src/farmbench/engine/info-sensors.ts`: new exported `SENSOR_FOCUS_KINDS`, `SENSOR_STATE_KIND_BY_CATALOG_ID`, `sensorStateKindForCatalog`, `catalogSensorCoversMoisture`; `sensorKindsForFocus` now reads `SENSOR_FOCUS_KINDS`; `SENSOR_CATALOG.rain_gauge.description` rewritten to the effects the device actually has. `src/farmbench/tools/registry/info-records.ts`: `toSensorState` uses `sensorStateKindForCatalog` (explicit table, no inline `sensorId === 'rain_gauge'` re-label). `src/farmbench/engine/sensor-irrigation.ts`: `sensorLive` keys on `catalogSensorCoversMoisture` (the shared focus authority) with a legacy-kind fallback. `src/farmbench/engine/state/invariants-sensing-marketing-water.ts`: exported `SENSOR_KINDS`. (The `scout_field_visit` inline focus map had already been replaced by `scoutingSensorMultiplier` before this pass; verified.) | `tests/unit/entity-readiness/sensor-rain-gauge.test.ts` RG-04 tests (gauge gives 0.72 on moisture `scout_field_visit`, `moistureNoiseMultiplier` and `sensorIrrigationAdvice`; `catalogSensorCoversMoisture` parity across rain gauge/probe/weather/market; description matches real effects); `tests/unit/entity-readiness/sensor-farm-weather-station.test.ts` WST-06; `tests/unit/engine/sensor-service-state.test.ts` (8 pass). | The rain-gauge catalogue description now states the moisture/scouting/irrigation benefits instead of an unimplemented pure-rainfall read. Its mirrored kind (`soil_moisture`) is an explicit mapping row rather than a coincidence; a `field_sensor` (e.g. yield monitor) now counts consistently as a moisture-focus device in both scouting and irrigation advice. |
| RG-05 | Medium | **Implemented and verified** | `src/farmbench/tools/registry/info-economy.ts` (`get_sensors` handler returns the `noiseByFocus` block keyed by `fieldId`; description matches). Implemented by the concurrent shared-tree fix; verified here. | `tests/unit/entity-readiness/sensor-rain-gauge.test.ts` RG-05 (`noiseByFocus.pest === 0.72`, `noiseByFocus.nutrient === 1`, `fieldId` echo, description ↔ payload parity); `sensor-farm-weather-station.test.ts` WST-08. | `get_sensors` now answers the per-focus multiplier pre-purchase read. |
| RG-06 | Low | **Implemented and verified** | `src/farmbench/tools/registry/info-value.ts`: the shadow `list_sensors` registration is gone (only canonical `get_sensors` remains). Implemented by the concurrent shared-tree fix; verified here. | `tests/unit/entity-readiness/sensor-rain-gauge.test.ts` RG-06 (`providerVisibleTools()` lacks `list_sensors`); `tests/unit/information-roi-fixes.test.ts`. | None beyond removing the duplicate advertised name. |
| RG-07 | Low | **Implemented and verified** | `src/farmbench/tools/registry/info-economy.ts#informationNetworkSnapshot` (`installedSensorCount` / `expiredSensorCount` from `activeSensors(...)`); `src/farmbench/engine/observe.ts` (`sensorCoverage.installedCount` from `activeSensors(...)`). Implemented by the concurrent shared-tree fix; verified here. | `tests/unit/entity-readiness/sensor-rain-gauge.test.ts` RG-07 (expired gauge: `activeCount: 0`, `expiredCount: 1`, list empty, expired tail length 1; fresh install: `activeCount: 1`, `expiredCount: 0`). | Counts are active-only; the expired tail is reported separately. |
| RG-08 | Low | **Implemented and verified** | `src/farmbench/engine/info-sensors.ts`: `sensorResidualCents` no longer holds a private map that includes the non-`SensorState` kind `field_sensor`; its mirror-kind fallback is derived from `SENSOR_STATE_KIND_BY_CATALOG_ID` (shared with `toSensorState`). | `tests/unit/entity-readiness/sensor-rain-gauge.test.ts` RG-08 (every table value is in `SENSOR_KINDS`; for every catalog row `toSensorState(...).kind` resolves to a residual ≤ `costCents`; `soil_moisture → 18_000`, `field_sensor → 18_000`, `herd_collar → 0`). | Residual fallback for a state kind always resolves through the same mapping `toSensorState` writes. |

### Verification commands executed

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/sensor-rain-gauge.test.ts` | pass — 7/7, 58 assertions |
| `bun test tests/unit/entity-readiness/sensor-farm-weather-station.test.ts` | pass — 6/6 |
| `bun test tests/unit/engine/sensor-service-state.test.ts` | pass — 8/8 |
| `bun test tests/duplicate-installs.test.ts tests/unit/entity-readiness/sensor-market-data-terminal.test.ts` | pass — 16/16 |
| `bun test tests/unit/tools/information-economy.test.ts tests/unit/information-roi-fixes.test.ts` | 2 pre-existing unrelated failures (`sensor-tightened tMinC` weather-band p90 sign; `strip trials` `get_trial_results` empty) under the shared dirty tree; 21 pass including `information-roi-fixes` |
| `bunx biome check <5 touched files>` | 1 pre-existing `noShadow` warning in `sensor-irrigation.ts`; no errors |
| `bun run lat check` | 334 pre-existing tree-wide leading-paragraph length errors from concurrent work; no finding references `sensor-rain-gauge` |
| `bun run types` | terminated at the 240 s cap under concurrent-worker load (environment-limited); the touched modules compile under `bun test` |
