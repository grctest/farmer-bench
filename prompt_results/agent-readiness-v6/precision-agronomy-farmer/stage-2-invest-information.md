# Stage 2 - Invest in information

Goal: `buy_sensor`, `get_sensors`/`list_sensors`, `subscribe`, `get_subscriptions`, `manage_consultation request/status`; catalog ids, field assignment, cash/owner hours, expiry, latency, noise reduction, duplicate aliases and dated freshness.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | one `buy_sensor` / `subscribe` entry each in `infoEconomyToolEntries`; `manage_consultation` | committed-artifact |
| Reachable | pass | `buy_sensor` rejects unknown ids with `UNKNOWN_ID`, quantity 1-10, field-scoped devices need a field assignment; charges cash and owner hours | committed-artifact |
| Executed | pass | `createInstalledSensor` / `createActiveSubscription` persist records; duplicate active subscriptions refused | committed-artifact |
| Effective | **partial** | `sensorNoiseMultiplier`/`subscriptionNoiseMultiplier` reduce observation noise only (prompt-side); no engine settlement path consumes them, so information spending cannot be credited except through better agent decisions | committed-artifact |
| Observable / recoverable | pass | sensor expiry, subscription lag and advised visit cost published | committed-artifact |
| Settled / durable | pass | `sensorResidualCents` values a sensor at or below purchase cost, so no NAV mint; prepaid 365-day term | committed-artifact |

## Trace

- Tools: `buy_sensor`, `get_sensors`, `subscribe`, `get_subscriptions`, `manage_consultation`.
- Owner symbols: `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG`, `#sensorNoiseMultiplier`, `#sensorResidualCents`; `src/farmbench/engine/info-subscriptions.ts#subscriptionNoiseMultiplier`, `#advisedLagDays`; `src/farmbench/engine/consultation.ts#SPECIALISTS`, `#requestConsultation`.
- Night caller: consultation reply resolution.
- Ledger/NAV: sensor capital, subscription prepaid, consultation fees.

## Findings

- **PA-02 (Medium)** paid information changes only observation noise, not any settlement variable. See `findings-and-fixes.md`.
