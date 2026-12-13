# Stage 5 — Settlement and recurrence

The purchase posts one cash expense, the terminal reaches NAV once at its catalog price (no mint),
and it persists through the year boundary without becoming a price authority. The purchase slot
does not recur indefinitely.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| One cash posting | `payCash(..., 'equipment')` (`info-economy.ts:377-382`) → one ledger pair, cash from ledger (`info-common.ts:55-82`) | source-verified |
| Residual | `sensorResidualCents('imagery') = market_terminal 12,000¢` (`info-sensors.ts:254-266`) | source-verified |
| NAV once | `sensorCapitalCents` prices each active `state.sensors` entry at catalog cost until 1,825 days, then drops it (`scoring.ts:385-407`); no other bucket counts sensors | source-verified |
| Forced haircut | `sensors: 0.5` (`scoring.ts:1097`) in `assembleNav` (`918-940`); holding basis 1 (`RAW_HAIRCUTS`, `1116+`) | source-verified |
| Year boundary | no reset/prune of either sensor array; expiry derived from dates | source-verified |
| Not a price authority | the terminal only scales advice noise; market truth is `marketPrice` (`info-advice.ts:516-540`); sale adjustment is capped at 100 bps (`market-advice.ts:68`, `526-536`) | source-verified |
| Capacity | lifetime `MAX_SENSORS` (`info-economy.ts:344-350`); no disposal tool | source-verified |

## Trace

- Public action: `buy_sensor` → `OK`.
- Engine mutation: ledger + both sensor arrays.
- Scheduler/Night: no recurring billing for the terminal.
- Persisted state/invariants: ledger, `info.sensors`, `state.sensors`.
- Observation: `get_sensors` residual; NAV bucket `sensors`.
- Ledger/NAV: 12,000¢ once; +12,000 book / +6,000 forced while active.
- Evidence: source-verified.

## Findings

- **MT-02 (Medium, shared with stage 2):** recurrence is capped for life by the unpruned 40-slot
  pool.
- **MT-09 (Low, economic note):** the forced-liquidation basis loses 6,000¢ on purchase (cash
  −12,000, sensor bucket +6,000); the holding basis is neutral. Payback depends on the unmeasured,
  capped advice improvement.

## Verdict

**Partially functional.** Settlement is single, mint-free and not a price authority; recurrence is
incomplete and the economic result is not demonstrated.
