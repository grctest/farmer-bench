# Stage 5 - Settlement, recurrence and durability

Purchase posts one cash expense, `sensorResidualCents` prices the device once in NAV, and the
terminal persists through the year boundary without becoming a price authority.

## Evidence matrix

| Gate | Result | Evidence (file:line) | Evidence class |
| --- | --- | --- | --- |
| Settled - one expense | Pass | `payCash`, info-economy.ts:375-380; info-common.ts:55-81 | source-verified |
| Settled - NAV once | Pass | `sensorCapitalCents` sums active residuals, scoring.ts:231-239 | source-verified |
| NAV neutral | Pass | market_terminal -> `SensorState.kind 'imagery'` (info-records.ts:34-35) -> `sensorResidualCents('imagery')` = market_terminal 12000 = cost (info-sensors.ts:261, :265) | source-verified |
| Durable - persists | Pass | `state.sensors` + `infoNetwork.sensors` in `FarmState`; `assertSensors` | source-verified |
| Durable - expiry | **Fail** | `SensorState` has no expiry and stays `active: true`, info-records.ts:39-50; no Night deactivation; `infoNetwork.sensors` never pruned | source-verified |
| Year boundary | Partial | advice benefit stops at `info` expiry; NAV residual continues from `state.sensors` | source-verified |
| Not a price authority | Pass | terminal only multiplies noise; truth stays internal, info-advice.ts:596-601 | source-verified |
| Repeatable | Partial | capacity leak after expiry (MT-01) | source-verified |

## Trace

- Public tool/action: `buy_sensor` (info-economy.ts:273).
- Registration/availability: phase `*`.
- Handler: info-economy.ts:279-406.
- Engine mutation: `payCash` (info-common.ts:55-81), sensor mirrors (info-economy.ts:381-392).
- Scheduler/Night: no sensor-expiry job.
- Persisted state/invariants: `state.sensors`, `infoNetwork.sensors`.
- Observation/alert: `get_sensors` expired list, info-economy.ts:426-428.
- Ledger/NAV: `equipment` debit / `cash` credit; NAV `sensorCapitalCents`.
- Symbols: `payCash`, `sensorCapitalCents`, `sensorResidualCents`, `toSensorState`.
- Evidence class: source-verified; runtime not re-probed.

## Notes

The residual equals the purchase price, so acquisition cannot mint NAV. The durability defect is
the un-expiring `state.sensors` mirror and the un-pruned `infoNetwork.sensors` array (MT-01,
MT-02). The `imagery` -> `market_terminal` residual mapping is the only thing that makes the
terminal's NAV correct; it is fragile and undocumented (MT-03).
