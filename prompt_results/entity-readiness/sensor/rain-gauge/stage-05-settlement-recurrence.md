# Stage 5 — Settlement and recurrence

Purchase posts one equipment expense and the gauge is counted once in NAV at its catalog residual
(with a 0.5 haircut). The 1,825-day lifetime is not enforced on the `state.sensors` record used by
advice/NAV, so an expired gauge keeps both benefits.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Purchase cash | `payCash` `info-economy.ts:375-380` | source-verified |
| Residual price | `sensorResidualCents` `info-sensors.ts:254-266` (kind `soil_moisture` → `rain_gauge`, 18,000¢) | source-verified |
| NAV once | `sensorCapitalCents` `scoring.ts:234-240`; consumed `609`; haircut `693`/`811` | source-verified |
| Expiry record (info side) | `InstalledSensor.expiresYearIndex/Day` `info-state.ts:30-32`; `activeSensors` `info-sensors.ts:156-169` | source-verified |
| No expiry/active transition on state side | `SensorState` `sensing-state.ts:17-43`; `toSensorState` `info-records.ts:39-50`; no `active: false` for sensors in `src` | source-verified |
| Year-boundary persistence | 365-day `infoNotExpired` algebra (`info-state.ts`; doc `information-programs.md:59-61`) | source-verified |

## Trace

- Public action: `buy_sensor`; `get_sensors`.
- Handler: purchase only; no disposal path.
- Engine mutation: cash −18,000¢, 1 h owner time, two records appended.
- Scheduler/Night: none for expiry.
- Persisted/invariants: survives tick and year boundary.
- Observation: `get_sensors` separates expired `info.sensors` from active.
- Ledger/NAV: once per active `state.sensors` record; `active` stays true.
- Evidence: source-verified.

## Verdict

**Partially functional.** One purchase and one NAV posting pass; lifetime durability fails
(RG-11) and multi-unit purchase double counts (RG-12).
