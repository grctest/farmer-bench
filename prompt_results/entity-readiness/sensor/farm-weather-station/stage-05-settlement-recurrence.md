# Stage 5 — Settlement and recurrence

Verifies purchase posts one cash expense, the station persists across boundaries and NAV counts it once.

| Claim | Evidence | Class |
|---|---|---|
| One cash expense | `buy_sensor:346-355` calls `payCash` once and adds owner hours | source-verified |
| Expiry dated | `createInstalledSensor:129-140` stamps 3,650-day expiry; `activeSensors:145-158` applies `infoNotExpired` | source-verified |
| NAV residual once | `sensorResidualCents('weather_station')` = 65,000¢; `scoring.ts#sensorCapitalCents:232-238` counts active sensors once | source-verified |
| Year boundary | `info-state.ts#addInfoDays` 365-day algebra wraps expiry into later years; persistence formats validate sensor records | source-verified |
| Invariants | sensing seam bounded in `invariants-sensing-marketing-water.ts` | source-verified |

**Trace:** `buy_sensor` → cash/ledger → sensor record → Night/year boundary → NAV residual.
**Verdict:** PASS.
