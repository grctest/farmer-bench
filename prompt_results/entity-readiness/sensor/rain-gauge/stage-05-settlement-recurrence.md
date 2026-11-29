# Stage 5 — Settlement and recurrence

Verifies purchase posts one cash expense, the residual prices the installed device without minting, and NAV persists once.

| Claim | Evidence | Class |
|---|---|---|
| One cash expense | `buy_sensor:346-355` calls `payCash` once | source-verified |
| Residual at/below cost | `sensorResidualCents('soil_moisture')` = 18,000¢ catalog cost (`info-sensors.ts:226-234`) | source-verified |
| NAV counts once | `engine/scoring.ts#sensorCapitalCents:232-238` iterates `state.sensors` with `active` flag | source-verified |
| Direct-kind gap | `sensorResidualCents('field_sensor')` = 0 because the alias map lacks the installed kind — RG-03 | source-verified |
| Persistence | 1,825-day expiry on the 365-day calendar; invariants bound sensing state | source-verified |

**Trace:** `buy_sensor` → cash → public sensor state (`soil_moisture`) → NAV residual once.
**Verdict:** PASS with RG-03.
