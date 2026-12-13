# Stage 2 - Invest in information (sensors, subscriptions, consultation)

Do information purchases debit real cash and owner hours, expire, reduce noise, and
resist duplicates, without ever revealing truth?

**Stage verdict: fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Exposed | `buy_sensor`, `get_sensors`, `list_sensors`, `subscribe`, `get_subscriptions`, `manage_consultation` each registered exactly once (registration grep) | source-verified | pass |
| Reachable - catalog | sensor ids come from `SENSOR_CATALOG` (`rain_gauge`, `soil_moisture_probe`, `yield_monitor`, `farm_weather_station`, `market_terminal`); subscription ids from `SUBSCRIPTION_CATALOG` | source-verified | pass |
| Reachable - cash/hours | handlers check cash (`INSUFFICIENT_FUNDS` with `borrow_operating_line`) and owner hours before mutating (`info-economy.ts` buy/subscribe paths) | source-verified | pass |
| Reachable - duplicates | `duplicateActiveSensor` refuses a second active device of the same id on the same scope; farm-wide devices are scope `null` (`info-sensors.ts`) | source-verified | pass |
| Executed - install | `createInstalledSensor` records `installedAt`, `expiresYearIndex`/`expiresDay` from `lifetimeDays`, `noiseMultiplier`, `coverageAcres`, `costCents`; ledger posts the purchase | source-verified | pass |
| Executed - subscribe | `createActiveSubscription` records prepaid term and covered sources; ledger posts the fee | source-verified | pass |
| Effective - noise | `sensorNoiseMultiplier` multiplies active sensor noise (floor 0.15) and feeds scouting (`info-economy.ts:646`), strip trials (`info-economy.ts:949`) and moisture advice (`sensor-irrigation.ts#moistureNoiseMultiplier`); `subscriptionNoiseMultiplier` feeds scouting and trials | source-verified | pass |
| Effective - lag/waivers | `advisedLagDays` and `advisedVisitCostCents` read the subscription's lag reduction and covered source ids (`info-subscriptions.ts`) | source-verified | pass |
| Effective - expiry | `activeSensors`/`activeSubscriptions` filter by `infoNotExpired`; `pruneExpiredSubscriptions` drops expired records | source-verified | pass |
| Executed - consultation | `manage_consultation request/status` charges cash and owner hours and returns dated advice; `adviceObservation` carries bias/accuracy instead of truth | source-verified | pass |
| Observable | `get_sensors`/`list_sensors`, `get_subscriptions`, VOI pricing rows, consultation status | source-verified | pass |
| Settled / durable | purchases post once; records persist with expiry dates | source-verified | pass |
| Priced into outcomes | no settlement consumes sensor/subscription accuracy; VOI is descriptive (F08-02) | source-verified | **gap - F08-02** |

## Trace

- Public tools: `buy_sensor sensorId fieldId`, `get_sensors`, `list_sensors`,
  `subscribe subscriptionId`, `get_subscriptions`,
  `manage_consultation action=request|status`.
- Registration: `infoEconomyToolEntries` (`src/farmbench/tools/registry/info-economy.ts`),
  `infoAdviceToolEntries`, `infoValueToolEntries`.
- Handler: info-economy invoke branches; `createInstalledSensor`,
  `createActiveSubscription`.
- Engine mutation: `extendedSystems.infoNetwork.sensors/subscriptionRecords`, ledger.
- Scheduler/Night: expiry filtering each read; sensor drift/recalibration via
  `advanceSensor...` in the Night pass (`src/farmbench/engine/sensor-irrigation.ts`).
- Observation: VOI portfolio, sensors list, subscription list.
- Ledger/NAV: purchase fees to the relevant expense account; installed sensors are
  valued at or below cost (`sensorResidualCents`).

## Notes

- Noise multipliers are bounded and published; a device improves fidelity only.
- `sensorResidualCents` caps installed-sensor valuation at purchase cost, so buying a
  sensor cannot mint NAV.
- Duplicate aliases (`get_sensors`/`list_sensors`) are distinct names over one
  implementation, not shadow registrations.
