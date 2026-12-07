# Stage 5 — Settlement and recurrence

The purchase posts one equipment expense and the station is counted once in NAV. Recurrence is
weaker: the 10-year lifetime is not enforced on the `state.sensors` record used by advice/NAV, so an
expired station keeps both benefits.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Purchase cash | `payCash` `info-economy.ts:375-380` | source-verified |
| NAV residual | `sensorCapitalCents` `scoring.ts:234-240`; consumed `609`; haircut `693`/`811` | source-verified |
| Residual price | `sensorResidualCents` `info-sensors.ts:254-266` (`weather_station` → `farm_weather_station`, 65,000¢) | source-verified |
| Expiry record | `InstalledSensor.expiresYearIndex/Day` (`info-state.ts:30-32`); `activeSensors` `info-sensors.ts:156-169` | source-verified |
| `state.sensors` has no expiry/active transition | `SensorState` `sensing-state.ts:17-43`; `toSensorState` `info-records.ts:39-50` (`active: true`); no `active: false` for sensors in `src` | source-verified |
| Year-boundary persistence | `infoNotExpired` 365-day algebra (`info-state.ts`, doc `information-programs.md:59-61`) | source-verified |

## Trace

- Public action: `buy_sensor`; later `get_sensors`.
- Handler: purchase only; no sale/disposal path for sensors.
- Engine mutation: cash −65,000¢, owner hours, two records appended.
- Scheduler/Night: none for expiry (drift Night only updates drift).
- Persisted/invariants: survives tick and year boundary as a normal state array.
- Observation: `get_sensors` separates `expired` from `active` for `info.sensors`.
- Ledger/NAV: once per active `state.sensors` record; `active` stays true.
- Evidence: source-verified.

## Verdict

**Partially functional.** Single purchase and single NAV count pass. Durability across the device
lifetime fails (WST-13, Medium); multi-unit purchase double-counts NAV and stacks moisture noise
(WST-14, Medium).
