# Stage summary — farm weather station

Evidence class for every row: **source-verified** (2026-12-29, seed 1 declared, `realism_v1`, standard 365-day opening, `full` observability). No runtime probe was performed.

| # | Stage | Exposed | Reachable | Executed | Effective | Observable | Settled / durable | Repeatable / economical | Stage verdict |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Catalog identity and acquisition | PASS | PASS | PASS | PASS | PASS | PASS (purchase cash) | PASS (guards fail safely) | **Functional** |
| 2 | Farm-wide binding | PASS | PASS | PASS | PASS | PARTIAL (response echoes field id) | PASS | PASS (expired unit re-buyable) | **Functional with low drift** |
| 3 | Honest error band | PASS | PASS | PASS | PARTIAL | PARTIAL | PASS | PARTIAL | **Partially functional** |
| 4 | Decision reach | PASS | PASS | PASS | PASS | PASS | PASS | PARTIAL | **Functional on explicit tools; partial on observation** |
| 5 | Settlement and recurrence | PASS | PASS | PASS | PASS | PASS | PASS | PASS | **Functional** |

## Gate notes

- **Exposed:** `buy_sensor` (`src/farmbench/tools/registry/info-economy.ts:275`) and `get_sensors` (:430) are single registry entries, phase `'*'`, domain `observe`, non-placeholder, `providerVisibleTools`/`exportToolSchemas` include them. `SENSOR_CATALOG` holds one `farm_weather_station` row (`src/farmbench/engine/info-sensors.ts:72`).
- **Reachable:** neither tool declares an `available` predicate or `prerequisite`; `availableToolsForState` admits them in every phase. The station needs no field id, costs 65,000¢ and 4 owner-hours.
- **Executed:** `buy_sensor` validates id/quantity/field → duplicate → cap → cash → owner hours → `createInstalledSensor` → `payCash` → `state.sensors` mirror; the dispatcher normalizes and validates args before invocation.
- **Effective:** `weatherSensorMultiplier` (0.5 for a fresh station) reaches `get_weather_forecast`, weather `get_advice`, imagery and moisture scouting/irrigation advice. It does **not** reach the `forecastOutlook`/`weatherOutlook` bands built in `observe-views.ts` (WST-04).
- **Observable/recoverable:** `get_sensors`, `get_info_network`, `get_info_value` and `get_observation.info.sensorCoverage` list the station; a missing station surfaces `buy_sensor` as the enabling tool in `get_info_value`. Station `SENSOR_DRIFT_DUE` notices name `recalibrate_sensor`, which is registered.
- **Settled and durable:** purchase posts one ledger pair (`equipment` debit / `cash` credit); `state.sensors` keeps the record across ticks and years; `sensorCapitalCents` counts it once at 65,000¢ until the catalog expiry (`scoring.ts:389`, `computeNav` line 916).
- **Repeatable/economical:** duplicate install and `quantity > 1` fail with `DUPLICATE_SENSOR` before any debit; expired hardware leaves `activeSensors` and may be rebought. The station is carried at full catalog cost, so the purchase is NAV-neutral until expiry (no depreciation), and no fixed-seed economic benefit was established.

