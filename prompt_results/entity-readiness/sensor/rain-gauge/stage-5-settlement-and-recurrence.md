# Stage 5 — Settlement and recurrence

Verdict: **Partial**. Evidence class: **source-verified**. Frame `rain-gauge-audit-2026` / `standard` / default opening / 365 days — recorded, not executed.

Claim: purchase posts one cash expense, `sensorResidualCents` prices the installed device without minting value, and the gauge persists through the year boundary and NAV once.

## Complete trace

| Link | Exact source | Current behavior | Evidence class |
|---|---|---|---|
| Purchase posting | `info-common.ts#payCash` (`:55-82`) called once at `info-economy.ts:393-398` | One ledger entry: debit `equipment` 18,000¢, credit `cash` 18,000¢; `cashCents` re-derived from `accountBalanceCents(ledger,'cash')`. | source-verified |
| Residual authority | `info-sensors.ts#sensorResidualCents` (`:272-284`) | `field_sensor`/`soil_moisture` → `rain_gauge` → 18,000¢; equal to purchase cost, so no minting. It is the installed **public** kind that is passed (`toSensorState:29-38` files the gauge as `soil_moisture`). | source-verified |
| NAV settlement | `scoring.ts#sensorCapitalCents` (`:361-381`), `navBasisLabels` (`:159`), `#navCore` (`:1021`) | For a known `sensorId`, NAV uses `definition.costCents` (18,000¢) and only after `compareInfoDates(current, expiry) <= 0`; `sensorResidualCents` is the fallback for unknown ids. Expired devices carry zero residual. `sensors` is a `basis` bucket (`:137`, `:198`). | source-verified |
| NAV read surface | `src/farmbench/tools/registry/observability.ts:1415` (`sensors: nav.sensors ?? 0`) | `get_nav_breakdown` exposes the sensor capital line; forced-liquidation basis applies the published basis weights (`scoring.ts:1067`, `:1099`). | source-verified |
| Persistence across boundary | `info-sensors.ts#activeSensors` (`:174-187`), `#sensorCatalogExpiry` (`:115-123`), `info-state.ts#infoNotExpired` | 1,825-day lifetime (~5 crop years); no Night pruning of `info.sensors` found; a 365-day run leaves the gauge active. Public mirror never clears `active`; expiry is derived from catalog lifetime. | source-verified |
| Invariants | `invariants-sensing-marketing-water.ts#assertSensors` (`:85-109`) on `state.sensors`; `#assertInfoNetworkExtendedState` (`:583-617`) | Public mirror bounded and id-unique. Installed-record array `infoNetwork.sensors` is **not** checked by the network invariant (F-06). | source-verified |
| Second catalog | `src/farmbench/catalog/data/sensors/sensors.json` via `catalog/sensors.ts#loadSensorCatalog`, exported by `src/farmbench/public/catalog.ts:133` | Public catalog omits `rain_gauge` and prices other devices at 45,000/180,000/220,000¢ vs the engine's 24,000/65,000/42,000¢ → F-03. | source-verified |
| Observation / alerts | `get_sensors` (`:436-462`) `residualBySensorId` uses `sensorDefinition().costCents` directly (18,000¢ for the gauge), consistent with NAV while live. | No duplicate cash event is published. | source-verified |
| Repeatability | Duplicate guard + 40-active cap (stage 2); `run_strip_trial`/`scout_field_visit` remain callable in later phases. | A second gauge on the same field is refused; a different field is a fresh scope. | source-verified |
| Economics | No fixed-seed dispatcher probe authorized or run. | Technical repeatability verified statically; 365-day economic viability **not established** (F-07). | source-verified (absence of probe) |

## Evidence / gate matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `get_sensors` and `get_nav_breakdown` are single, provider-visible reads. |
| Reachable | Pass | No cash, certification or enabling-tool prerequisite blocks the read after purchase. |
| Executed | Pass | Single `postLedgerEntry`; no second posting on read or install. |
| Effective | Pass | Residual equals cost; NAV adds at most cost and drops on expiry. |
| Observable / recoverable | Partial | `residualBySensorId` agrees with NAV for the gauge, but the second public catalog disagrees (F-03); `get_sensors` misses its advertised per-focus field (F-02). |
| Settled / durable | Pass | One cash posting, one NAV bucket, survives year boundary. |
| Repeatable / economical | Technical pass; economics not established | Guards fail safely; no runtime 365-day proof (F-07). |
