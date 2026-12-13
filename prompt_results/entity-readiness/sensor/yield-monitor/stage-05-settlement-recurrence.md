# Stage 5 — Settlement and recurrence

The purchase posts one cash expense, the monitor reaches NAV once at its catalog price (no mint),
and it persists across the tick and year boundary without touching canonical harvest yield truth.
The purchase slot does not recur indefinitely (YM-04).

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| One cash posting | `payCash(..., 'Sensor purchase: ...', 'equipment')` (`info-economy.ts:377-382`) → one debit/credit pair and ledger-derived cash (`info-common.ts:55-82`) | source-verified |
| Residual | `sensorResidualCents('yield_monitor') = 42,000¢` (`info-sensors.ts:254-266`) | source-verified |
| NAV once | `sensorCapitalCents` counts each active `state.sensors` entry at catalog cost until `installedAt + 3,650 days`, then drops it (`scoring.ts:385-407`); no other bucket counts sensors | source-verified |
| Forced haircut | `sensors: 0.5` (`scoring.ts:1097`) applied in `assembleNav` (`918-940`); holding basis 1 (`RAW_HAIRCUTS`, `1116+`) | source-verified |
| Year boundary | no reset or prune of either sensor array; expiry derived by `infoNotExpired`/`compareInfoDates` | source-verified |
| Canonical yield untouched | harvest code reads no sensors (stage 4); NAV only prices the device | source-verified |
| Capacity | lifetime `MAX_SENSORS` check (`info-economy.ts:344-350`); no disposal tool | source-verified |
| Once | one record per id; duplicate ids rejected by `assertSensors` (`invariants-sensing-marketing-water.ts:84-126`) | source-verified |

## Trace

- Public action: `buy_sensor` → `OK {costCents, ownerHours, noiseMultiplier, installed}`.
- Engine mutation: ledger + both sensor arrays.
- Scheduler/Night: no recurring billing; strip-trial Night reads the stored trial band, not the
  current sensor array.
- Persisted state/invariants: ledger, `info.sensors`, `state.sensors`.
- Observation: `get_sensors` residual by id; NAV bucket `sensors`.
- Ledger/NAV: 42,000¢ once; +42,000 book / +21,000 forced while active.
- Evidence: source-verified.

## Findings

- **YM-04 (Medium, shared with stage 2):** recurrence is capped for life by the 40-slot pool that
  expired records never leave.
- **YM-10 (Low, economic note):** the forced-liquidation basis loses 21,000¢ on purchase
  (cash −42,000, sensor bucket +21,000); the holding basis is exactly neutral. Payback depends on
  the unmeasured value of trial precision.

## Verdict

**Partially functional.** Settlement is single and mint-free; recurrence/durability is incomplete
and the economic result is not demonstrated.
