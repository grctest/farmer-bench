# Stage 1 — Portfolio purchase

Claim class: source-verified.

## Evidence matrix

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | `infoEconomyToolEntries` (`tools/registry/info-economy.ts:258ff`): `buy_sensor` (261), `get_sensors` (401), `subscribe` (440), `get_subscriptions` (539), `scout_field_visit` (581), `run_strip_trial`, `get_trial_results`, `record_marketing_plan`, `submit_forecast` (1067), `get_forecast_calibration` (1229); spread in `tools/registry.ts:142` |
| Reachable | Pass | Phase `*`; availability via `availableToolsForState` (no extra gate). Catalog-priced: sensor from `SENSOR_CATALOG` (`engine/info-sensors.ts:34-95`), subscription from `SUBSCRIPTION_CATALOG` (`engine/info-subscriptions.ts:32-85`) — caller price args never read |
| Executed | Pass with flaw | `buy_sensor`: unknown→`UNKNOWN_ID`, field-required, `duplicateActiveSensor` (`:318-331`), cash (`:339-349`), owner hours (`:350-354`), one `payCash` (`:364-369`), ids `SEN-<id>-<y>-<d>-<n>` (`:356-363`). Flaw: quantity 1–10 creates identical copies bypassing the duplicate check (F110-02). `subscribe`: prune expired (`pruneExpiredSubscriptions:138-143`), `ALREADY_ACTIVE`, cash+hours, `payCash` (`info-economy.ts:469-524`) |
| Effective | Pass | Records persisted in `extendedSystems.infoNetwork` (`readInfo/withInfo`) + mirrored `state.sensors` (`:375-381`); expiry via `addInfoDays(lifetime)` |
| Observable/recoverable | Pass | `get_sensors` returns active/expired/catalogue/residuals; `get_subscriptions` returns per-source multipliers (`:562-572`); errors name `available` ids |
| Settled/durable | Pass | Single ledger debit per purchase (`payCash`); subscription cost 365-day term (`durationDays:365`); NAV residual ≤ cost via `sensorResidualCents` (`info-sensors.ts:254-266`, consumed `scoring.ts:237`) so purchase cannot mint NAV |
| Repeatable/economical | Partial | Rebuy blocked while active (`DUPLICATE_SENSOR`/`ALREADY_ACTIVE`); sensor cap counts expired records (F110-03) |

## Trace

`TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` (order 79/80) → `availableToolsForState` → `validateToolArgs` → handler (catalog lookup → cash/hours checks → `createInstalledSensor`/`createActiveSubscription` → `payCash` → `withInfo`) → Night: racks filtered by `activeSensors/activeSubscriptions` at use time (no Night caller needed) → observation `get_sensors/get_subscriptions` → NAV: sensor residual bucket.
