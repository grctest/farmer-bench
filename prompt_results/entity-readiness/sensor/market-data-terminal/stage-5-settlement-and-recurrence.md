# Stage 5 — Settlement and recurrence

**Stage verdict: Fully functional.** Purchase posts one balanced cash expense, NAV prices the device once from the same catalog cost, it persists across the year boundary, and it never becomes a price authority.

## Evidence matrix

| Gate | Result | Exact source symbol / lines | Class |
|---|---|---|---|
| Exposed | Pass | purchase/reads as stages 1–2; no separate settlement tool for sensors | source-verified |
| Reachable | Pass | cash/hours gates before posting (`info-economy.ts:368-383`); insufficient funds names `borrow_operating_line` (`:373`) | source-verified |
| Executed — one posting | Pass | `payCash(state, 12000, …, 'equipment')` `info-economy.ts:393-398` → `info-common.ts#payCash:55-82` posts exactly one debit `equipment`/credit `cash` and recomputes `finance.cashCents` from the ledger | source-verified |
| Effective — NAV once, no mint | Pass | `scoring.ts#sensorCapitalCents:361-381` adds `definition.costCents` (12,000) for a live `SENSOR_CATALOG` id and stops carrying residual past `addInfoDays(installedAt, 1825)`; `toSensorState` maps `market_terminal` to public kind `'imagery'` (`info-records.ts:34-35`) whose fallback residual is also 12,000 (`info-sensors.ts#sensorResidualCents:272-284`) | source-verified |
| Durable across boundary | Pass | `activeSensors` uses inclusive `infoNotExpired` (`info-sensors.ts:174-187`); 365-day `addInfoDays` wraps the install/expiry dates; residual uses the same expiry (`scoring.ts:372-379`) | source-verified |
| Not a price authority | Pass | terminal never writes `state.market`; advice is `settlementInput:false` (`observe.ts:2881-2887`); the sale nudge is capped at 100 bps from persisted signals (`market-advice.ts:533-555`) | source-verified |
| Observable / recoverable | Pass | `get_sensors` publishes `residualBySensorId` (`info-economy.ts:449-460`); `get_nav_breakdown`/scoring expose the capital line; duplicate/purchase refusals are non-destructive | source-verified |
| Repeatable | Pass | replacement allowed after expiry: cap counts active only (`info-economy.ts:336,360`), duplicate guard uses `activeSensors` (`info-sensors.ts:189-200`) | source-verified |

## Complete operational trace

- **Public tool / action and exact schema:** no dedicated settlement tool; purchase (`buy_sensor`) and reads (`get_sensors`, `get_info_network`, `get_observation`/`get_nav_breakdown`) carry the whole lifecycle.
- **Registration and availability predicate:** unchanged from stages 1–2 (`observe` domain, phase `'*'`, no prerequisite).
- **Handler:** `buy_sensor` posts cash after all guards (`info-economy.ts:367-410`); no further terminal-specific handler runs on settlement.
- **Engine mutation:** `payCash` (debit `equipment` 12,000 / credit `cash` 12,000) plus `withInfo`/`addOwnerHours` (0.5 h) and the appended `info.sensors` + `state.sensors` records. Ledger is balanced and cash is derived from `accountBalanceCents(ledger,'cash')`, so no money is minted.
- **Scheduler / Night caller:** none for the device itself. The terminal's downstream signal is settled by the Night advice sweep (`finance-system.ts:185` → `market-advice.ts#advanceAdviceNight`); sensor drift Night (`sensor-irrigation.ts#advanceSensorDriftNight`) excludes this kind via `RECALIBRABLE_SENSOR_KINDS:271-275`.
- **Persisted state and invariants:** `info.sensors`, `state.sensors`, ledger accounts; `MAX_SENSORS=40` active-only; unique id; `scoring.ts#sensorCapitalCents` requires `sensor.active` and a catalog match before applying residual.
- **Observation or alert:** `get_sensors.residualBySensorId`, `informationNetworkSnapshot.installedSensorCount`, NAV breakdown; stale advice/signal alerts belong to the feed, not the device.
- **Ledger and NAV settlement:** one ledger posting at purchase; NAV counts the catalog cost once while live, zero after the 1,825-day expiry; no sale/depreciation entry for the terminal exists (no `sell_sensor` tool), and the public `sell_automation` path (`operations.ts:766-800` → `automation-assets.ts#sellAutomationAsset:552`) concerns automation assets, not this installed sensor.
- **Exact source symbols:** `src/farmbench/tools/registry/info-economy.ts:buy_sensor:281-424` (posting `:393-410`); `src/farmbench/tools/registry/info-common.ts#payCash:55-82`; `src/farmbench/engine/scoring.ts#sensorCapitalCents:361-381`; `src/farmbench/engine/info-sensors.ts#sensorResidualCents:272-284`, `#activeSensors:174`, `#sensorCatalogExpiry:115`; `src/farmbench/tools/registry/info-records.ts#toSensorState:28-55`; `src/farmbench/engine/observe.ts:2881-2887`; `src/farmbench/engine/market-advice.ts:533-555`.
- **Evidence class:** source-verified; no runtime probe.

## Notes

- The device cannot be sold back through `sell_automation`; its capital value is a scored residual, not a liquidation asset. That is consistent with the published model (`lat.md/information-programs.md#Sensors and subscriptions`: residual priced at or below purchase cost).
- A 365-day source frame cannot prove the 5-year residual decay executes at runtime; expiry arithmetic is source-verified, not probed. Economic viability is therefore reported separately as not established.
