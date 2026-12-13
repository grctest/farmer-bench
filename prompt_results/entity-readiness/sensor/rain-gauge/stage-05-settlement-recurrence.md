# Stage 5 — Settlement and recurrence

The purchase posts exactly one cash expense, the installed device is priced at its catalog cost (no
mint), and the gauge persists through the year boundary and is counted once in NAV. Durability of
the purchase *slot* is the weak point (RG-03), and forced-liquidation NAV halves the carried value.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| One cash posting | `payCash(state, costCents, 'Sensor purchase: ...', 'equipment')` (`info-economy.ts:377-382`) → one `postLedgerEntry` debit/credit pair, `cashCents` recomputed from the ledger (`info-common.ts:55-82`) | source-verified |
| No caller price | `costCents = sensor.costCents * quantity` (`info-economy.ts:351`) | source-verified |
| Residual pricing | `sensorResidualCents` `info-sensors.ts:254-266` maps public kinds to catalog ids and returns `sensorDefinition(id).costCents` (unknown kind → 0) | source-verified |
| NAV capital | `sensorCapitalCents` `src/farmbench/engine/scoring.ts:385-407`: counts each active mirror sensor at catalog cost until `installedAt + lifetimeDays`, else `sensorResidualCents(kind)`; `state.sensors` is the only counted copy | source-verified |
| Forced haircut | `FORCED_LIQUIDATION_HAIRCUTS.sensors = 0.5` (`scoring.ts:1097`) applied in `assembleNav` (`scoring.ts:918-940`); holding basis is 1 (`RAW_HAIRCUTS`, `scoring.ts:1116+`) | source-verified |
| Year boundary | no reset/prune of `info.sensors` or `state.sensors` in year rollover; expiry is derived by `infoNotExpired` (`info-sensors.ts:156-169`) and `compareInfoDates` in NAV | source-verified |
| Once | one install record → one NAV line per id; duplicate ids rejected by `assertSensors` (`invariants-sensing-marketing-water.ts:84-126`) | source-verified |
| Lifetime | 1,825 days (`info-sensors.ts:42`) | source-verified |
| Capacity durability | `MAX_SENSORS` lifetime check (`info-economy.ts:344-350`); no disposal tool | source-verified |

## Trace

- Public action: `buy_sensor` success → `OK` with `costCents`, `ownerHours`, `installed`.
- Handler/engine mutation: ledger entry plus both sensor arrays.
- Scheduler/Night: no recurring billing for a sensor (one-time purchase).
- Persisted state/invariants: ledger, `info.sensors`, `state.sensors`.
- Observation: `get_sensors` residual by id; `nav` bucket `sensors`.
- Ledger/NAV: 18,000¢ debit once; NAV +18,000 book / +9,000 forced per active gauge.
- Evidence: source-verified.

## Findings

- **RG-03 (Medium, shared with stage 2):** recurrence is capped for life: expired records are never
  pruned or sold, so the 40-slot `MAX_SENSORS` pool is consumed permanently by dead devices.
- **RG-10 (Low):** economic note rather than a defect: on the forced-liquidation basis the purchase
  destroys 9,000¢ of NAV immediately (cash −18,000, sensor bucket +18,000 × 0.5); on the holding
  basis it is exactly NAV-neutral. Payback therefore depends entirely on the unmeasured value of the
  noise reduction, which no committed artifact in this folder demonstrates.

## Verdict

**Partially functional.** Settlement is single and mint-free; recurrence/durability is incomplete
(RG-03) and the economic result is not demonstrated.
