# Findings and fixes: market data terminal

Evidence frame: seed `1`, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed). All current claims are **source-verified**; prior-audit text is **historical**. No runtime probe was performed.

## Findings by severity

| ID | Severity | Finding |
|---|---|---|
| F-MT-04 | Medium | Bundled sensor catalog omits `market_terminal` and disagrees on prices with the engine catalog |
| F-MT-05 | Low | `buy_sensor` echoes a caller `field_id` for a farm-wide terminal even though the install is unbound |

Critical: 0 · High: 0 · Medium: 1 · Low: 1. Neither finding blocks the core loop.

---

## F-MT-04 (Medium) — Bundled sensor catalog omits the terminal and disagrees on prices

- **Where:** `src/farmbench/catalog/data/sensors/sensors.json:1-55` contains only three rows (`soil_moisture_probe`, `farm_weather_station`, `yield_monitor`), no `market_terminal`, and its prices conflict with the engine authority `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG:34-95`:
  - `soil_moisture_probe`: bundled `cost_cents: 45000` vs engine `costCents: 240_00` (24,000).
  - `farm_weather_station`: bundled `cost_cents: 180000` vs engine `costCents: 650_00` (65,000).
  - `yield_monitor`: bundled `cost_cents: 220000` vs engine `costCents: 420_00` (42,000).
  - `market_terminal`: engine row `:84-94` (12,000 c, `noiseMultiplier 0.7`, `coverageAcres null`, 1,825 d) has no bundled row at all.
- **Live surfaces:** `src/farmbench/catalog/sensors.ts#loadSensorCatalog:9-13` and `#parseSensorCatalog:16-31` expose the bundle through `src/farmbench/public/catalog.ts:133`; `src/farmbench/catalog/loader.ts#buildCatalogBundle:273` folds it into the run bundle and `hashCatalogBundle` provenance. The info tools do **not** read it (`info-economy.ts:136,293,447` use engine `SENSOR_CATALOG`).
- **Why it matters:** an operator or agent consulting the public catalog sees no purchasable terminal and the wrong prices for three shared devices, while `buy_sensor`/`get_sensors` quote the engine catalog. It is a catalog-authority and run-provenance inconsistency, not a dispatcher failure. `lat.md/catalog-domains.md#Water, sensors, and contracts` presents the sensor catalog as part of the data contract.
- **Exact fix:** add a `market_terminal` row to `sensors.json` (`id: 'market_terminal'`, `kind: 'market_terminal'`, `cost_cents: 12000`, `accuracy_pct`/`noise_pct` matching `0.7` noise, `install_days` compatible with `installOwnerHours: 0.5`, `coverage_acres: 0`, `supported_crop_ids: []`, `provenance` per the register) and reconcile the three shared `cost_cents` values to `SENSOR_CATALOG`; then add a cross-reference check in `src/farmbench/catalog/loader.ts#buildCatalogBundle` (near the existing whole-bundle checks) that every engine `SENSOR_CATALOG` id has exactly one bundled row with equal `costCents`, so future drift fails catalog load instead of shipping. Alternatively single-source `SENSOR_CATALOG` from the bundled rows so there is one authority.
- **Positive regression:** `loadSensorCatalog()` returns a `market_terminal` row at 12,000 c and the three shared prices equal `SENSOR_CATALOG`; `get_sensors`/`buy_sensor` quote the same 12,000 c; the bundle hash changes once on the fix and is then stable across identical runs.
- **Negative regression:** a bundled row whose id is absent from `SENSOR_CATALOG`, or whose `cost_cents` differs, fails `buildCatalogBundle` with a named error before any run starts; removing `market_terminal` from the bundle fails the same check.

## F-MT-05 (Low) — `buy_sensor` echoes a field id for a farm-wide install

- **Where:** `src/farmbench/tools/registry/info-economy.ts:buy_sensor:332-335` forces `fieldScope = null` for `coverageAcres === null`, but the success payload echoes `fieldId: fieldId.length === 0 ? null : fieldId` at `:416`. For `market_terminal` with `field_id: 'f1'`, `data.fieldId` is `'f1'` while `data.installed[0].fieldId` and `get_sensors` show no field binding.
- **Why it matters:** a text-only agent may believe the terminal is scoped to `f1`, when `marketSensorMultiplier` deliberately passes `fieldId=null` (`info-sensors.ts:260-265`). Localized response/schema drift; the persisted truth and the multiplier are correct.
- **Exact fix:** in `info-economy.ts:buy_sensor` result data, echo the persisted scope instead of the raw argument: `fieldId: fieldScope`, and optionally add `scope: sensor.coverageAcres === null ? 'farm_wide' : 'field'`.
- **Positive regression:** buying `market_terminal` with `field_id:'f1'` returns `data.fieldId === null`, `data.installed[0].fieldId === null`, and `marketSensorMultiplier` still tightens price advice; buying `rain_gauge` with the same valid field echoes that field.
- **Negative regression:** a field-scoped device with an unknown `field_id` returns `UNKNOWN_FIELD` with no state change (`:316-327`); a second farm-wide terminal returns `DUPLICATE_SENSOR` with `fieldId:null` and no cash movement (`:339-358`).

---

## Resolved since prior audit (source-verified current, do not re-report as open)

These were open or flagged in prior/matching audits; current source was re-derived and the gaps are closed:

- **RESOLVED-S1/S2/S3 hold.** `marketSensorMultiplier` is source-bound to `kind:'market_terminal'` with farm-wide scope (`src/farmbench/engine/info-sensors.ts:260-265` → `#sensorNoiseMultiplier:203-220`); purchase price comes only from `SENSOR_CATALOG` (`info-economy.ts:367`); a fresh signal can move `sell_spot` only inside the server-owned `ADVICE_SALE_PRICE_CAP_BPS=100` (`market-advice.ts:65`, clamped at `:546-551`, applied at `markets-tool-sell-spot.ts:701-719`); hidden price truth is never published (`info-network.ts#adviceObservation:429-468`).
- **MD-03 corrected.** `sellAutomationAsset` (`automation-assets.ts:552`) is exposed as `sell_automation` at `tools/registry/operations.ts:766-800` (order 76.5) with a caller-price-free handler; no shadow registration remains.
- **Purchase price / hidden price.** `buy_sensor` uses `sensor.costCents`, has no price argument in its closed generated schema, and no caller price reaches `payCash`; `adviceObservation`'s error band is derived from published parameters and the rounded value, never the realized noise draw.
- **MT-01 (field-bound farm-wide terminal silently dead) resolved.** `info-economy.ts:332-335` forces `fieldScope = null` whenever `coverageAcres === null`, so a terminal cannot be installed with a binding field id; `marketSensorMultiplier`'s `fieldId=null` therefore always sees it.
- **MT-02 (lifetime cap over unpruned expired records) resolved.** `info-economy.ts:336,360` computes `activeInstalled = activeSensors(info.sensors, current)` and caps on that count; expired records no longer block replacement. Comment at `:359` states this explicitly.
- **MT-03 (`quantity > 1` bypasses duplicate guard) resolved.** `info-economy.ts:339-347` explicitly refuses `quantity > 1` with `DUPLICATE_SENSOR` before money moves; `quantity` is also bounded to 1–10 at `:297-304`.
- **Prior F-01 (drift/recalibration not reaching the market multiplier) dispositioned, not re-reported.** Drift is deliberately scoped to moisture sensors by `src/farmbench/engine/sensor-irrigation.ts#RECALIBRABLE_SENSOR_KINDS:271-275` (`soil_probe`, `soil_moisture`, `weather_station`); the terminal advertises a static 0.7 multiplier and has no recalibration contract. A static multiplier is honest for this entity, so this is a design scope, not an open defect. Class: historical lead + source-verified scope check.
- **Runtime caveat carried forward.** No fixed-seed dispatcher probe was authorized or run; all stage verdicts are static-source conclusions. Committed artifacts would be dated evidence, not proof of today's runtime.
