# Stage 1 — Portfolio purchase

**Header:** seed `farmer-bench-110-audit` (declared, not executed) · ruleset `realism_v1` ·
opening `standard` (10,000,000¢ cash) · horizon 365 days / 1,460 ticks · source-only
audit, runtime not re-probed.

**Stage verdict: Functional (source-verified).** Sensors and subscriptions are
provider-visible, reachable from the opening without a domain prerequisite, priced from
closed catalogs rather than caller input, charged once through the ledger, and written
as state-bound assets/records with unique ids and inclusive expiry. Duplicate active
units are refused and expired units are pruned before caps are applied.

## Evidence matrix

| Gate | Public tool / action | Schema & registration | Handler (source symbol) | Engine mutation / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Evidence class | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `buy_sensor` | `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries`, order 79, domain `observe`, `action: 'buy_sensor'`, phase `*`, generated schema; no `placeholder`/`agentSafe` flag | `buy_sensor.invoke` (info-economy.ts, lines ~281–424) | Synchronous handler mutation; no scheduler | `extendedSystems.infoNetwork.sensors[]` + `state.sensors[]`; id `SEN-<sensorId>-<year>-<day>-<n>`; `createInstalledSensor` in `info-sensors.ts#createInstalledSensor` | `get_sensors` (79.5) lists active/expired and `catalogue`; `toSensorState` accuracy = `1 - noiseMultiplier` (`info-records.ts#toSensorState`) | `payCash(...,'Sensor purchase: <id>','equipment')` → debit equipment / credit cash; `scoring.ts#sensorCapitalCents` adds `definition.costCents` while active | source-verified | Functional |
| Exposed | `subscribe` | `infoEconomyToolEntries`, order 80, domain `observe`, phase `*`; explicit rejection of caller `noiseMultiplier`/`noise_multiplier` | `subscribe.invoke` (info-economy.ts, lines ~475–581) | Synchronous handler mutation | `infoNetwork.subscriptionRecords[]` + `infoNetwork.subscriptions[]`; record id via `createActiveSubscription` (`info-subscriptions.ts`); inclusive 365-day expiry | `get_subscriptions` (80.5) publishes `expiresAt`, coverage, per-source fidelity | `payCash(...,'Information subscription: <id>')` → debit `professional_fees` / credit cash | source-verified | Functional |
| Reachable | `buy_sensor`, `subscribe` | No `available` predicate and no `prerequisite` domain on either entry; `availableToolsForState` (`src/farmbench/tools/registry.ts#availableToolsForState`) keeps both in every phase | Same handlers | — | Opening cash 10,000,000¢ covers all catalog prices (12,000–65,000¢ sensors; 18,000–60,000¢ subscriptions) | — | — | source-verified | Reachable |
| Executed | `buy_sensor` | `quantity` 1–10 but `quantity > 1` refused as duplicate-by-construction; field assignment required for field-scoped devices | `sensorDefinition` → `duplicateActiveSensor` → `payCash` → `withInfo(addOwnerHours(...))` | One `payCash` posting and one appended record per accepted call | `activeSensors` filters by `infoNotExpired`; one active unit per `sensorId`+scope; `MAX_SENSORS = 40` counts only active | `UNKNOWN_ID`, `UNKNOWN_FIELD`, `DUPLICATE_SENSOR`, `LIMIT_REACHED`, `INSUFFICIENT_FUNDS`, `NO_OPERATOR` all leave state unchanged | Cash falls once; `state.sensors` mirror grows by one | source-verified | Functional |
| Executed | `subscribe` | Catalog id looked up via `subscriptionDefinition`; caller fidelity rejected | `hasActiveSubscription` → `pruneExpiredSubscriptions` → `payCash` → `withInfo` | One `payCash` posting and one appended record per accepted call | `hasActiveSubscription` blocks a second active record; `MAX_SUBSCRIPTIONS = SUBSCRIPTION_CATALOG.length`; `pruneExpiredSubscriptions` drops stale records | `ALREADY_ACTIVE`, `LIMIT_REACHED`, `INSUFFICIENT_FUNDS`, `UNKNOWN_ID` leave state unchanged | Cash falls once; subscriptions are prepaid expense, no NAV asset | source-verified | Functional |
| Effective | catalog trust boundary | `SENSOR_CATALOG` / `SUBSCRIPTION_CATALOG` are closed arrays; `publishedSensorNoiseMultiplier` and `subscriptionDefinition` are the only price/fidelity authorities | `info-sensors.ts#sensorNoiseMultiplier`, `#publishedSensorNoiseMultiplier`; `info-subscriptions.ts#adviceSubscriptionMultiplier` | — | A caller cannot set price or noise; fidelity is catalog-owned | `get_sensors`/`get_subscriptions` echo `catalogAuthority` | — | source-verified | Functional |
| Observable / recoverable | `get_sensors`, `get_subscriptions`, `get_advice` | Orders 79.5 / 80.5 / 54, phase `*` | `activeSensors`, `activeSubscriptions`, `adviceAlerts` (`info-state.ts`), `expiredSubscriptionIds` branch in `get_advice` | — | Expiry is inclusive (`infoNotExpired`), so an item expiring today still counts | `get_advice` returns `expiredSubscriptionIds`, `inactiveOfferId`, `enablingTool: 'subscribe'`; advice reads inside the freshness window alert with `enablingTool: 'get_advice'` | — | source-verified | Functional |
| Settled / durable | purchase ledger + NAV | — | `payCash` recomputes `finance.cashCents` from `accountBalanceCents(ledger,'cash')` | Persisted in the run state and opening/terminal snapshots | `assertStateInvariants` validates sensor ids and active flags; `scoring.ts#sensorCapitalCents` uses the same catalog lifetime as `activeSensors` | `get_nav_breakdown` publishes the `sensors` bucket with basis `NAV_BUCKET_BASES.sensors` | Sensor cost leaves cash and reappears as a bounded NAV bucket; subscription cost is an expense only | source-verified | Functional |
| Repeatable / economical | `buy_sensor` after expiry, `subscribe` next season | — | `duplicateActiveSensor` / `hasActiveSubscription` consult only active records | — | Subscriptions last 365 days and must be re-bought in a second season; sensors last 1,460–3,650 days and legitimately carry over | `get_sensors` lists expired units; `get_advice` offers a renewal id | Re-purchase posts a new expense | source-verified | Functional |

## Trace

1. **Exposure.** `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts#TOOL_REGISTRY`) is built
   once from `orderedTools`, which spreads `infoEconomyToolEntries`. `buy_sensor` (79),
   `get_sensors` (79.5), `subscribe` (80), `get_subscriptions` (80.5) have no
   placeholder/agent-safe flag, so `providerVisibleTools` → `exportToolSchemas` exposes
   them; `availableToolsForState` keeps them in every phase (`phase: '*'`).
2. **Reachability.** Neither mutation declares `available` nor `prerequisite`; from the
   standard opening cash of 10,000,000¢ every catalog price is affordable. Dispatch
   admission follows `findTool` → `isAgentAdmitted` → `isToolAvailableInPhase` →
   `validateToolArgs`/`normalizeToolArgKeys` → `invokeToolCore`
   (`runner/dispatcher.ts#invokeToolCore`, `runner/tool-validation.ts#validateToolArgs`,
   `tools/registry-types.ts#normalizeToolArgKeys`).
3. **Execution.** `buy_sensor` resolves a catalog id, validates quantity/field, refuses
   duplicates, debits cash once via `payCash` and appends a unique `InstalledSensor`;
   `subscribe` rejects caller fidelity, prunes expired records, refuses duplicates and
   appends one `ActiveSubscription`. Handlers return replacement state; the dispatcher
   commits it after validation (`tools.md#Dispatcher sessions`).
4. **Effectiveness.** Prices, noise multipliers, lifetimes and coverage are all
   catalog-owned; `SENSOR_CATALOG`/`SUBSCRIPTION_CATALOG` are closed. No caller value
   reaches a price or fidelity decision.
5. **Observation and recovery.** `get_sensors` publishes active/expired devices and
   `catalogAuthority`; `get_subscriptions` publishes inclusive `expiresAt`, covered
   source ids and per-source fidelity; `get_advice` names `subscribe` when a feed has
   lapsed and `get_advice` for reads nearing expiry.
6. **Settlement and durability.** `payCash` posts a balanced ledger entry and derives
   cash from the ledger. `sensorCapitalCents` (`engine/scoring.ts`) prices active
   sensors at catalog cost until the catalog lifetime expires, matching the
   `info-sensors.ts#activeSensors` authority; subscriptions are consumed expenses.
   The `sensors` NAV bucket is a published basis-bearing bucket.
7. **Repeatability and economics.** Duplicate active assets are refused, expired assets
   are pruned, and a new season requires re-purchase of feeds. Hardware carries over by
   design. No information-asset purchase mints NAV: cost leaves cash once and is either
   carried at cost (sensor) or expensed (subscription).

## Stage findings

- None. This stage's gates all pass (source-verified).
