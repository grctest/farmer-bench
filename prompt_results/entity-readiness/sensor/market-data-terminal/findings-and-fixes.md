# Findings and fixes

Re-derived on 2026-12-29 from the current tree for `prompts/plan-prompt/sensor-05-market-data-terminal.md`. Evidence class for every finding: `source-verified` (no runtime probe was run). Prior remediation notes supplied `historical` pointers (MT-01..MT-04); each was re-checked against current source below.

No Critical (core-loop blocker, state corruption, harness crash, money mint) or High defect was found on the live public path. One Medium boundary defect (F6), one Medium catalog-parity defect (F1), and three Low latent/reporting gaps (F2, F3, F5) were found, plus one Low long-horizon bookkeeping risk (F4/F7).

## Re-check of the prompt's remaining caveats

| Prior caveat | Current source status |
|---|---|
| MT-01 (field-bound farm-wide terminal silently dead / blocks replacement) | Fixed in the public tool (`fieldScope` coercion to `null`, `info-economy.ts:332-335`); still latent in `createInstalledSensor` (F2) for hand-crafted/legacy state |
| MT-02 (lifetime `MAX_SENSORS` cap over unpruned expired records) | Fixed: cap uses `activeSensors` (`info-economy.ts:336,360`) |
| MT-03 (`quantity > 1` bypasses the duplicate guard) | Fixed: `quantity > 1` returns `DUPLICATE_SENSOR` (`info-economy.ts:341-343`) |
| MT-04 (bundled catalog omits the terminal and disagrees on prices) | **Still open** (F1) |

## Findings

### F1 — Medium — bundled sensor catalog contradicts the live sensor table (MT-04)

- Evidence: `source-verified`.
- Where: `src/farmbench/catalog/data/sensors/sensors.json` vs `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG`.
- What: the bundled JSON loaded by `src/farmbench/catalog/sensors.ts#loadSensorCatalog` and hashed into run provenance (`src/farmbench/catalog/loader.ts:476,529,572`) contains only `soil_moisture_probe`, `farm_weather_station` and `yield_monitor`. It omits `market_terminal` and `rain_gauge`, and disagrees on prices (45,000 vs 24,000c; 180,000 vs 65,000c; 220,000 vs 42,000c), kinds (`soil_moisture` vs `soil_probe`) and coverage (40 vs 60 acres; 0 vs 120). `lat.md/catalog-domains.md#Water, sensors, and contracts` tells readers that `loadSensorCatalog` "loads hardware", so the published catalog authority is materially misleading even though no live engine path consumes the bundle.
- Fix: make one authority. Either generate `SENSOR_CATALOG` from the validated JSON (preferred: add `market_terminal` + `rain_gauge`, align prices/kinds/lifetimes, and derive the engine table from `loadSensorCatalog`), or align `sensors.json` exactly to `SENSOR_CATALOG` and rewrite `lat.md/catalog-domains.md` to state that the live catalogue is `info-sensors.ts#SENSOR_CATALOG`. Add `tests/unit/catalog/sensor-catalog-parity.test.ts` asserting row-for-row equality of ids, kinds, `costCents`, `noiseMultiplier`, `lifetimeDays` and `coverageAcres`.
- Positive regression: parity test passes and `loadSensorCatalog()` includes `{ id: 'market_terminal', costCents: 12000, noiseMultiplier: 0.7, coverageAcres: null }`.
- Negative regression: changing only `SENSOR_CATALOG`'s `market_terminal.costCents` (or leaving it out of the JSON) fails the parity test instead of silently shipping a second price table.

### F2 — Low — `createInstalledSensor` does not coerce farm-wide field binding (residual MT-01)

- Evidence: `source-verified`.
- Where: `src/farmbench/engine/info-sensors.ts#createInstalledSensor` (line 147-171) with `#sensorNoiseMultiplier` (203-220) and `#duplicateActiveSensor` (189-200).
- What: the public `buy_sensor` tool normalizes a farm-wide device to `fieldId: null`, but the engine constructor accepts any `fieldId` for a `coverageAcres: null` definition. Such a record is invisible to `marketSensorMultiplier` (the farm-wide query passes `fieldId = null` and the loop skips records with a non-null `fieldId`) while `duplicateActiveSensor` still matches it (`coverageAcres === null`), so it would be dead and block replacement.
- Fix: in `createInstalledSensor`, set `fieldId: sensor.coverageAcres === null ? null : input.fieldId` (and reject a non-null `fieldId` when a farm-wide definition is supplied, or coerce with a documented rule). Optionally make `sensorNoiseMultiplier` treat any active sensor whose `coverageAcres === null` as farm-wide regardless of its persisted `fieldId`.
- Positive regression: `createInstalledSensor({ sensorId: 'market_terminal', fieldId: 'f1', ... }).fieldId === null` and `marketSensorMultiplier([thatSensor], current) === 0.7`.
- Negative regression: a record with `coverageAcres: null` and `fieldId: 'f1'` must not yield `1` (dead) or block a second farm-wide install.

### F3 — Low — `sensorResidualCents` has no direct `market_terminal` key

- Evidence: `source-verified`.
- Where: `src/farmbench/engine/info-sensors.ts#sensorResidualCents` (lines 272-284).
- What: the `catalogId` map covers `soil_moisture`, `field_sensor`, `soil_probe`, `weather_station`, `yield_monitor`, `imagery` (→ `market_terminal`) but not `market_terminal` itself, so `sensorResidualCents('market_terminal') === 0` while `sensorResidualCents('imagery') === 12000`. The live scoring path is safe because `sensorCapitalCents` looks the catalog up by `sensorId` first (`scoring.ts:393-407`), but the exported helper's contract ("residual value of a public sensor kind") is wrong for the catalog kind.
- Fix: add `market_terminal: 'market_terminal'` to `catalogId` (and prefer a single kind→catalog mapping shared with `toSensorState` so the two cannot drift).
- Positive regression: `sensorResidualCents('market_terminal') === 12000` and `sensorResidualCents('imagery') === 12000`.
- Negative regression: unknown kinds still return 0.

### F4 — Low — `infoNetwork.sensors` is unbounded and unchecked while the mirror is capped at 400

- Evidence: `source-verified`.
- Where: `src/farmbench/engine/info-state.ts#InfoEconomyExtension` (`sensors?: readonly InstalledSensor[]`), `src/farmbench/tools/registry/info-economy.ts:398-415`, `src/farmbench/engine/state/invariants-sensing-marketing-water.ts:86-114` (`MAX_ROUND5_ENTRIES = 400` applies to `state.sensors` only).
- What: every purchase appends to both arrays with no pruning. `assertInfoNetworkExtendedState` (`invariants-sensing-marketing-water.ts:588-640`) never validates `infoNetwork.sensors`. Within a 365-day horizon the 40-active cap bounds the count (all lifetimes are ≥ 1,460 days, so nothing expires inside one season), but a multi-year run can exceed 400 mirror entries and trip the invariant as a `HARNESS_ERROR`.
- Fix: prune expired `infoNetwork.sensors` entries (or cap the history in `withInfo`) on the Night sweep, and validate the shape/length in `assertInfoNetworkExtendedState` using the same bound as `assertSensors`.
- Positive regression: after installing and expiring 400 sensors across simulated years, the Night sweep keeps the arrays ≤ 400 and `assertSensors` passes.
- Negative regression: the current code throws `sensors must be a bounded array` on tick 401 with 401 records.

### F5 — Low — `buy_sensor` success echoes the caller field id for a farm-wide device

- Evidence: `source-verified`.
- Where: `src/farmbench/tools/registry/info-economy.ts:389` (installed record uses `fieldScope`) vs `:416` (`data.fieldId: fieldId.length === 0 ? null : fieldId`).
- What: buying `market_terminal` with `fieldId: 'F-1'` installs with `fieldId: null` (correct) but the response says `fieldId: 'F-1'`, so the agent's result disagrees with persisted state.
- Fix: return `fieldId: fieldScope` (or omit the key for farm-wide devices) and add the supplied value to `ignoredArgs`.
- Positive regression: `buy_sensor({sensorId:'market_terminal', fieldId:'F-1'})` returns `data.fieldId === null` and the stored record has no `fieldId`.
- Negative regression: field devices still echo their installed `fieldId`.

### F6 — Medium — market terminal tightens only the `price` topic, not the other market topics

- Evidence: `source-verified`.
- Where: `src/farmbench/tools/registry/info-advice.ts:577-583`.
- What: `sensorMultiplier` is `marketSensorMultiplier(...)` only when `topic === 'price'`; `basis`, `hta`, `options` and `supply_shock` are all `ADVICE_TOPICS` and grounded in the same market price (`adviceTopicTruth`), and `basis`/`hta` are decision-usable contract rails (`adviceBasisLockDecision`/`adviceHtaDecision`, `markets.ts:977`, `marketing-contracts.ts:872`). A terminal buyer gets no fidelity gain on those reads (response correctly reports `marketSensorMultiplier: 1`).
- Fix: choose the market sensor multiplier for every `cropScopedTopic`/market topic rather than only `price`:
  `const sensorMultiplier = weather !== null ? weatherSensorMultiplier(...) : marketTopic ? marketSensorMultiplier(...) : 1;`
  Keep weather on `weatherSensorMultiplier`. Publish a test that a delivered basis/HTA signal narrows its band after install.
- Positive regression: with one `market_terminal`, `get_advice(topic:'basis')` returns `marketSensorMultiplier: 0.7` and an `errorBand` strictly smaller than the same read without the sensor.
- Negative regression: a `soil_moisture_probe` or the absence of a terminal leaves `marketSensorMultiplier` at 1 on a price/basis read.

### F7 — Low — no removal path; expired sensor records accumulate in `get_sensors`

- Evidence: `source-verified`.
- Where: `src/farmbench/tools/registry/info-economy.ts#buy_sensor` (no seller), `get_sensors` lines 443-446, `src/farmbench/engine/observe.ts:5681`.
- What: there is no `sell_sensor`/`remove_sensor`; an install cannot be undone or recovered, and expired entries stay in `infoNetwork.sensors`, `get_sensors.expired` and the `installedCount`/`sensorCoverage` counts (which use raw array length) for the rest of the run.
- Fix: either add a bounded `sell_sensor` action that credits the residual and removes the record, or prune expired records on the Night sweep and change `get_sensors`/`observe` counts to active-only (or split `installedCount` into `active`/`expired`).
- Positive regression: after expiry, `get_sensors` reports the terminal in `expired` and the active count is 0; a sell/remove path (if added) returns no more than the residual and clears both arrays.
- Negative regression: buying then expiring then buying again must not leave a duplicate id or an unbounded expired list.

## Summary table

| ID | Severity | Area | Live-path impact | Fix owner |
|---|---|---|---|---|
| F1 | Medium | catalog parity (MT-04) | none on live tools; misleading exported catalog | `catalog/data/sensors/sensors.json` + `engine/info-sensors.ts` |
| F6 | Medium | market-topic fidelity scope | partial decision reach (basis/HTA) | `tools/registry/info-advice.ts:577-583` |
| F2 | Low | farm-wide field-binding helper (residual MT-01) | legacy state only | `engine/info-sensors.ts#createInstalledSensor` |
| F3 | Low | residual helper mapping | fallback only | `engine/info-sensors.ts#sensorResidualCents` |
| F4 | Low | unbounded info sensor record growth | multi-year only | `engine/info-state.ts` / Night sweep / invariants |
| F5 | Low | response echo mismatch | cosmetic | `tools/registry/info-economy.ts:416` |
| F7 | Low | no removal / expired counts | cosmetic/long-run | `tools/registry/info-economy.ts` / `engine/observe.ts` |

## Resolved items not re-reported

- `marketSensorMultiplier` is source-bound for farm-wide terminals and the fresh signal is capped (`ADVICE_SALE_PRICE_CAP_BPS`).
- `sellAutomationAsset` is exposed as `sell_automation` (`operations.ts:831-849`); it sells automation assets, not sensors, so it does not provide a sensor sale path.
- Purchase price derives from catalog cost and hidden price is never published.

## Implementation status (2026-01-02)

Every finding in this report is implemented in the current tree and verified with the regression suite `tests/unit/entity-readiness/sensor-market-data-terminal.test.ts` (6 tests, all passing) plus the targeted checks recorded in [verification.md](verification.md). No finding is Blocked.

| ID | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F1 | Medium | Implemented and verified | `src/farmbench/catalog/data/sensors/sensors.json` (all 5 catalog rows: ids, kinds, `cost_cents`, `coverage_acres` incl. `null`, `lifetime_days`, `noise_multiplier`); `src/farmbench/catalog/schemas.ts#SensorDefinitionSchema` (adds `field_sensor`/`market_terminal` kinds, nullable `coverage_acres`, `lifetime_days`, `noise_multiplier`); `lat.md/catalog-domains.md` now names `info-sensors.ts#SENSOR_CATALOG` as the live authority | `sensor-market-data-terminal.test.ts` "F1: bundled sensor JSON matches the live SENSOR_CATALOG row for row" — row-for-row equality of ids/kinds/costCents/noiseMultiplier/lifetimeDays/coverageAcres, the `market_terminal` row asserted at 12,000c/0.7/1,825d/null, and negative parity checks for a drifted price and a missing row |
| F6 | Medium | Implemented and verified | `src/farmbench/tools/registry/info-advice.ts`: `sensorMultiplier` now uses `cropScopedTopic` (price, basis, hta, supply_shock) instead of `topic === 'price'`; `errorBandBeforeSensor`/`errorBandAfterSensor` published for every `cropScopedTopic` | `sensor-market-data-terminal.test.ts` "F6: market terminal tightens price-grounded topics beyond price" — basis/hta/supply_shock report `marketSensorMultiplier: 0.7` with `errorBandAfterSensor < errorBandBeforeSensor` and narrower than a no-sensor read; a `yield` read stays at 1 |
| F2 | Low | Implemented and verified (fix was already in the shared tree; regression added) | `src/farmbench/engine/info-sensors.ts#createInstalledSensor` coerces `fieldId` to `null` for `coverageAcres === null` | `sensor-market-data-terminal.test.ts` "F2: createInstalledSensor coerces a farm-wide terminal to a null field" — `fieldId === null`, `marketSensorMultiplier([sensor], current) === 0.7`, field devices still keep their field |
| F3 | Low | Implemented and verified (fix was already in the shared tree; regression added) | `src/farmbench/engine/info-sensors.ts#sensorResidualCents` `catalogId` map includes `market_terminal` | `sensor-market-data-terminal.test.ts` "F3: sensorResidualCents prices the market terminal kind and its mirror" — `market_terminal`/`imagery` → 12,000c, unknown → 0 |
| F4 | Low | Implemented and verified | `src/farmbench/engine/sensor-irrigation.ts#pruneExpiredInstalledSensors` (called by `advanceSensorDriftNight` on every Night sweep) prunes expired records from both `infoNetwork.sensors` and `state.sensors`; `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertInfoNetworkExtendedState` bounds `infoNetwork.sensors` to `MAX_ROUND5_ENTRIES` and validates every field | `sensor-market-data-terminal.test.ts` "F4: the Night sweep prunes expired installs and the invariant bounds the list" — expired terminal dropped from both arrays, state re-validates, and 401 records throw `infoNetwork.sensors must be a bounded array` |
| F5 | Low | Implemented and verified (fix was already in the shared tree; regression added) | `src/farmbench/tools/registry/info-economy.ts#buy_sensor` returns `fieldId: fieldScope` (persisted scope, not the caller's field id) | `sensor-market-data-terminal.test.ts` "F5/F7 ..." — `buy_sensor({sensorId:'market_terminal', fieldId})` returns `fieldId: null` and the stored record has `fieldId: null` |
| F7 | Low | Implemented and verified | `src/farmbench/engine/observe.ts` `sensorCoverage.installedCount`/`sensors` are active-only; `src/farmbench/tools/registry/info-economy.ts` `installedSensorCount` is active-only plus new `expiredSensorCount`, `get_sensors` adds `activeCount`/`expiredCount`; expired records are pruned on the Night sweep (F4) | `sensor-market-data-terminal.test.ts` "F5/F7 ..." — after expiry `get_sensors` reports 0 active / 1 expired, `get_info_network.installedSensorCount === 0`, and `observation.info.sensorCoverage.installedCount === 0` with `marketNoiseMultiplier === 1` |

Intentional behavior changes:
- `get_sensors` and `get_info_network` counts are now active-only (the expired list and `expiredSensorCount` still disclose dead installs until the Night sweep prunes them).
- Market-terminal noise reduction now covers `basis`, `hta` and `supply_shock` in addition to `price`; `yield`, `buyer_reputation`, weather and equipment topics are unchanged.
- The bundled sensor catalog mirror changed content, so `loadCatalogBundle().hash` changes; golden/reference artifacts that pin the pre-fix catalog hash are stale by design (not regenerated here).

