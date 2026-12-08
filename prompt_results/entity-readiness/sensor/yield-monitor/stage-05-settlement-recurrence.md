# Stage 5 - Settlement, recurrence and durability

Purchase posts one cash expense, the monitor's residual reaches NAV once, and the device
persists through the tick and year boundary without affecting canonical yield truth.

## Evidence matrix

| Gate | Result | Evidence (file:line) | Evidence class |
| --- | --- | --- | --- |
| Settled - one expense | Pass | `payCash` posts a single debit/credit pair, info-economy.ts:375-380; info-common.ts:55-81 | source-verified |
| Settled - NAV once | Pass | `sensorCapitalCents` sums `sensorResidualCents(kind)` for active sensors, scoring.ts:231-239 | source-verified |
| NAV neutral | Partial | `yield_monitor` SensorState kind -> `sensorResidualCents('yield_monitor')` = 42000 = purchase cost, info-records.ts:28-38, info-sensors.ts:254-266; but scored NAV applies the 0.5 sensor haircut (scoring.ts:693, :811), so a purchase lowers scored NAV by 21,000 cents | source-verified |
| Durable - state persists | Pass | `state.sensors` and `infoNetwork.sensors` are part of `FarmState`; invariants bound them, invariants-sensing-marketing-water.ts:71, :84-... | source-verified |
| Durable - expiry | **Fail** | `SensorState` has no expiry field (`active` fixed true at install, info-records.ts:39-50); no Night code sets it false (grep of `state.sensors`). `infoNetwork.sensors` retains expired rows (no prune). | source-verified |
| Durable - year boundary | Partial | `info.sensors` benefits stop after expiry via `activeSensors`; `state.sensors` keeps contributing NAV and irrigation use | source-verified |
| Canonical yield untouched | Pass | sensor path reads noise only; it never writes field yield/cropStand | source-verified |
| Repeatable - second cycle | Partial | capacity leak after expiry (YM-01); functionality itself repeatable | source-verified |

## Trace

- Public tool/action: `buy_sensor` (info-economy.ts:273); `get_sensors` (:412).
- Registration/availability: phase `*`.
- Handler: info-economy.ts:279-406.
- Engine mutation: `payCash` (info-common.ts:55-81) and sensor mirrors (info-economy.ts:381-392).
- Scheduler/Night: no sensor-expiry job exists.
- Persisted state/invariants: `state.sensors`, `infoNetwork.sensors`.
- Observation/alert: `get_sensors` `expired` list (info-economy.ts:426-428) is the only expiry signal.
- Ledger/NAV: `equipment` debit / `cash` credit; NAV `sensorCapitalCents`.
- Symbols: `payCash`, `sensorCapitalCents`, `sensorResidualCents`, `toSensorState`.
- Evidence class: source-verified; runtime not re-probed.

## Notes

Purchase is genuinely NAV-neutral (residual equals cost), so there is no money mint. The
durability defect is on the other side: because `state.sensors` never expires and
`infoNetwork.sensors` is never pruned, an aged device keeps its NAV residual forever and keeps
consuming a capacity slot. See YM-01 and YM-02.
