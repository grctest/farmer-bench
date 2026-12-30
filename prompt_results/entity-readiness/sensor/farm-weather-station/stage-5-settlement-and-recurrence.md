# Stage 5 — Settlement and recurrence

Scope: purchase posts one cash expense, the station persists through the tick and year boundary, and its value is counted once in NAV with a visible enabling tool when absent.

Evidence class: **source-verified** (2026-12-29; seed 1 declared, `realism_v1`, standard opening, 365-day horizon, `full` observability). No dispatcher or live-run probe.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | PASS | `buy_sensor`/`get_sensors` are in `TOOL_REGISTRY` and provider-visible; `get_info_value` publishes `pricing.sensors[].enablingTool = 'buy_sensor'` for every catalog row, including the station | source-verified |
| Reachable | PASS | Purchase needs only cash (65,000¢) and 4 owner-hours; `availableToolsForState` admits it in every phase; insufficient cash returns `INSUFFICIENT_FUNDS` with `enablingTool: 'borrow_operating_line'` | source-verified |
| Executed | PASS | `buy_sensor` posts exactly one ledger pair via `payCash(state, costCents, 'Sensor purchase: ...', 'equipment')` (`info-economy.ts:398-403`; `info-common.ts:55-75`) and writes both `info.sensors` and `state.sensors` | source-verified |
| Effective | PASS | `sensorCapitalCents` (`scoring.ts:389-406`) reads `state.sensors`, finds `farm_weather_station` in `SENSOR_CATALOG`, and adds `definition.costCents` (65,000¢) to the `sensors` NAV bucket while the catalog expiry has not passed; a second owner of the same device cannot be counted because the record is unique | source-verified |
| Observable and recoverable | PASS | `get_sensors` lists active sensors/expiry; `get_info_network` lists active sensors; `get_info_value` names `buy_sensor` for absent devices; expiry removes the device from `activeSensors` while the expired array remains visible, and a re-buy succeeds | source-verified |
| Settled and durable | PASS | The record lives in two persisted arrays; the tick's `advanceSensorDriftNight` (`sensor-irrigation.ts:106`, called from `machinery-system.ts:734`) only spreads `state.sensors`; no year-boundary reset of `extendedSystems.infoNetwork` or `state.sensors` exists in the tree | source-verified |
| Repeatable and economical | PASS | Duplicate install and `quantity > 1` fail with `DUPLICATE_SENSOR` before posting cash or owner hours; an expired device is re-buyable; the 3,650-day lifetime spans the whole 365-day horizon | source-verified |

## Trace

- **Purchase settlement** — `buy_sensor` deletes nothing and only calls `payCash` after all guards pass (`info-economy.ts:367-408`). `payCash` posts `debit equipment / credit cash` once and rewrites `finance.cashCents` from the ledger (`info-common.ts:55-75`). The ledger `equipment` account is not double-counted in NAV: `computeNav` reads only `receivables`, `prepaid_expenses` and `prepaid_taxes` from ledger balances (`scoring.ts:910-913`), while the sensor asset enters through the `sensors` bucket.
- **NAV counting** — `sensorCapitalCents` (`scoring.ts:389-406`): if the device is active and `compareInfoDates(current, installedAt + lifetimeDays) <= 0` it adds `definition.costCents`; past expiry it adds nothing. The `sensorResidualCents` fallback is used only when the catalog definition is missing (which keeps an unknown kind at its catalog/id cost or 0). `computeNav` adds it once at `scoring.ts:916`, and terminal forced liquidation includes `liquidation.sensors` in the equipment recovery bucket (`scoring.ts:1847`).
- **Durability** — the `InstalledSensor` is appended to `extendedSystems.infoNetwork.sensors` and its `SensorState` mirror to `state.sensors`. Year-boundary logic changes `clock.yearIndex` (`engine/clock.ts:140`) and does not rebuild `infoNetwork`; the station's expiry (`addInfoDays` → year/day) is compared against the current date by `infoNotExpired` (`info-state.ts:342`) through `activeSensors` (`info-sensors.ts:174`) and by `sensorExpired` (`sensor-irrigation.ts:179`).
- **Enabling tool when absent** — the observation's `catalogues.sensors` lists `farm_weather_station` (built from `SENSOR_CATALOG` in `observe.ts:513-524`), and `get_info_value`'s `pricing.sensors` includes `enablingTool: 'buy_sensor'`. `get_sensors` returns the full `catalogue` so an agent with no station can still reach the purchase path.
- **Recovery/guard paths** — every refusal in `buy_sensor` returns `state` unchanged before `payCash`: `UNKNOWN_ID` (with catalog list), `VALIDATION_ERROR` (quantity / missing field), `UNKNOWN_FIELD`, `DUPLICATE_SENSOR`, `LIMIT_REACHED`, `INSUFFICIENT_FUNDS` (names `borrow_operating_line`), `NO_OPERATOR` (owner-hour cap). The dispatcher also locks a third identical failing call for the phase (`runner/dispatcher.ts:1375-1388`).
- **Recurrence** — the station is a 3,650-day device, so within a 365-day run it persists across all four phases and any year boundary; a second purchase after expiry is allowed because `activeSensors` uses `infoNotExpired`.

## Stage verdict

**Functional.** The purchase settles once, NAV counts the station once at or below cost until expiry, persistence survives ticks and the year boundary, and every guard fails safely with a specific code and an enabling tool. Economics were not probed; the source shows the station is carried at full catalog cost (no depreciation) while live, so the purchase is NAV-neutral until expiry.

