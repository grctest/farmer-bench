# Stage 1 - Portfolio purchase

Sensors and feeds cost real cash, bind to fields or sources, and cannot be bought with caller prices.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | `buy_sensor`, `get_sensors`, `subscribe`, `get_subscriptions` in `infoEconomyToolEntries` ([[src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries]]), registered at `registry.ts:141` |
| Reachable | Pass | Cash and owner-hour checks before purchase (`info-economy.ts:350-365`, `504-517`) |
| Executed | Pass | One `payCash` debit + one installed/active record with unique id (`info-economy.ts:366-384`, `518-535`) |
| Effective | Pass (purchase) | Prices come from the closed catalogs, not callers: [[src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG]], [[src/farmbench/engine/info-subscriptions.ts#SUBSCRIPTION_CATALOG]] |
| Observable | Pass | `get_sensors`/`get_subscriptions` publish catalogue and active records |
| Settled | Pass | Purchase posts to the ledger; residual enters NAV (stage 5) |
| Repeatable | Pass | `duplicateActiveSensor` and `hasActiveSubscription` reject duplicates |

## Trace

- Tool/schema: `buy_sensor` (sensorId/sensor aliases, quantity 1-10, optional field), `subscribe` (subscriptionId aliases). Phase `*`.
- Registration: `infoEconomyToolEntries` is spread into `orderedTools` at `registry.ts:141`; schemas exported via `exportToolSchemas`.
- Handler: `info-economy.ts:279-406` (buy_sensor) and `457-544` (subscribe).
- Engine mutation: `createInstalledSensor` ([[src/farmbench/engine/info-sensors.ts#createInstalledSensor]]), `createActiveSubscription` ([[src/farmbench/engine/info-subscriptions.ts#createActiveSubscription]]); mirrors into `state.sensors` (`toSensorState`) and `extendedSystems.infoNetwork`.
- Scheduler/Night: none required; records are read by date on each observation.
- Persisted state/invariants: `info.sensors`, `info.subscriptionRecords`, `state.sensors`.
- Observation: `get_sensors`, `get_subscriptions`.
- Ledger/NAV: `payCash` debits cash; `sensorCapitalCents` adds residual NAV.
- Source symbol: [[src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries]]. Evidence class: **source-verified**.

No caller-supplied price is accepted: cost is `sensor.costCents * quantity` / `offer.costCents`.
