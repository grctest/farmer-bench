# Stage 7 — NAV scoring

Does `sensorCapitalCents` bucket the capital at settlement rather than losing it?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Capital helper exists | Yes | `src/farmbench/engine/scoring.ts:233-240` |
| Used in NAV build | Yes | `scoring.ts:609` then summed at `:641,693-738`
| Residual at or below cost | Yes | `sensorResidualCents` `src/farmbench/engine/info-sensors.ts:249-266` |
| Kind mapping covers catalog | Yes | `info-sensors.ts:255-262` matches `toSensorState` `info-records.ts:28-38` |
| Counts expired sensors | **Yes** (Low, F5) | only `sensor.active` is checked, and nothing clears it |

## Trace

- Tool/schema: not a tool; settlement helper.
- Handler: `sensorCapitalCents(state)` over `state.sensors`.
- Ledger/NAV: included in the NAV breakdown under `sensors`.
- Source symbol: `src/farmbench/engine/scoring.ts#sensorCapitalCents`.
- Evidence class: source-verified.

Verdict: Functional bucketing; expiry handling is loose (F5).
