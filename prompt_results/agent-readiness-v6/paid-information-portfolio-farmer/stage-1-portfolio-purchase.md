# Stage 1 - Portfolio purchase

Verdict: **Fully functional**.

Goal: sensors and information feeds cost real cash, bind to fields or sources, and cannot be bought with caller prices.

## Public surface

- `buy_sensor` - `src/farmbench/tools/registry/info-economy.ts` entry at order 79, phase `'*'`, no `available` predicate (always advertised). Schema enumerates `SENSOR_CATALOG` ids (`available: SENSOR_CATALOG.map(...)`).
- `subscribe` - same file, order 80, phase `'*'`, no `available` predicate; schema enumerates `SUBSCRIPTION_CATALOG` ids.
- `get_sensors` (79.5), `get_subscriptions` (80.5) - read-only companions.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Registration | `infoEconomyToolEntries` spread into `TOOL_REGISTRY`; one entry per name, no duplicate | source-verified |
| Availability | no state predicate, so reachable in every phase (`'*'`) | source-verified |
| Handler | `buy_sensor` branch around `src/farmbench/tools/registry/info-economy.ts:275`; `subscribe` at `:469` | source-verified |
| Identity guard | `duplicateActiveSensor` (`src/farmbench/engine/info-sensors.ts:189`) refuses a second active device of the same kind/field | source-verified |
| Cash gate | handler compares `state.finance.cashCents` with catalog cost and returns `INSUFFICIENT_FUNDS` | source-verified |
| Labour gate | `ownerHoursError(state, installHours)` before installation | source-verified |
| Engine mutation | `createInstalledSensor` (sensor) / `createActiveSubscription` (feed); subscriptions first call `pruneExpiredSubscriptions` (`src/farmbench/engine/info-subscriptions.ts:142`) and refuse a duplicate active record | source-verified |
| Persisted state | installed sensors and subscription records live on the run state; `sensorResidualCents` (`info-sensors.ts:272`) is read by `src/farmbench/engine/scoring.ts:370` for NAV | source-verified |
| Observation | `get_sensors` / `get_subscriptions` readouts; `get_observation` info slice | source-verified |
| Ledger/NAV | catalog-priced purchase posts an expense and the NAV residual never exceeds purchase cost (`sensorResidualCents` <= catalog cost per `lat.md/information-programs.md#Sensors and subscriptions`) | source-verified (NAV read); ledger account not re-derived |

## Gate results

- Exposed: pass - one registry entry each, provider-visible, catalog-enumerated ids.
- Reachable: pass - cash + owner hours are the only prerequisites, both state-derived.
- Executed: pass - synchronous handler mutation with duplicate and funds guards.
- Effective: pass - creates the asset the fidelity stage consumes.
- Observable/recoverable: pass - `INSUFFICIENT_FUNDS`/duplicate refusals are specific; status tools list held assets.
- Settled/durable: pass - NAV residual from `sensorResidualCents`; subscriptions are prepaid 365 days and pruned after expiry.
- Repeatable: pass - a second season must re-purchase because subscriptions expire.

No findings at this stage.
