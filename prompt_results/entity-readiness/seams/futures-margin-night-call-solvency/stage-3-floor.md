# Stage 3 - Floor

`futuresMaintenanceFloorCents` applies a standing-aware floor and triggers a
call only below it - but the agent-facing readout derives a different floor and
hides the call deadline.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Floor authority | `futuresMaintenanceFloorCents(state, position, markCents)` | source-verified `src/farmbench/engine/market-system.ts:1247-1256` |
| Floor formula | `mark * quantity * 0.06 * standingFactor` | source-verified `market-system.ts:1252-1255`, `markets.ts:134`, `:153` |
| Standing factor | `1 + (50 - processorScore)/500` | source-verified `market-system.ts:1253-1254` |
| Call trigger | equity (`margin + unrealized`) below the floor | source-verified `market-system.ts:1378-1383` |
| Call stamp | `marginCallDeadlineDay = day + 3`, `marginCallYearIndex` | source-verified `market-system.ts:1392-1409`, `:1259` |
| Overdue test | year mismatch OR `day >= deadline` | source-verified `market-system.ts:1381-1383` |
| Liquidation | balanced settlement entries, position removed, notice | source-verified `market-system.ts:1411-1451` |
| Agent readout | floor from **entry** notional, no standing factor | source-verified `src/farmbench/engine/observe-views.ts:983-999` |
| Readout deadline | not disclosed | source-verified `observe-views.ts:954-1010` (no margin-call fields) |
| Readout enabler | `buy_futures` | source-verified `observe-views.ts:999` |
| Persisted floor reader | `marginFloorCents` written at Night is not read by the view | source-verified `market-system.ts:1985`, `observe-views.ts:983-988` |

## Trace

At Night, `enforceFuturesMaintenance` computes equity and the mark-based floor;
if equity is below it, a first breach stamps a 3-day call and a notice naming
`deposit_futures_margin`; a breach whose deadline is due liquidates. The
position readout in `observe-views.ts` instead recomputes
`entryPrice * quantity * 0.06` for its `marginCallRisk` flag, omits
`marginCallDeadlineDay`, and points at `buy_futures`.

## Gates

- Exposed: **pass**.
- Reachable: **pass**.
- Executed: **pass**.
- Effective: **pass** - the floor is state-derived and standing-aware.
- Observable: **fail** (F2) - the displayed floor can be below or above the
  enforced one (mark vs entry notional; no standing factor), the deadline is
  hidden, and the named enabler opens a new position instead of curing the call.
- Durable: **pass** - the call fields persist on the position.

## Notes

- The standing read uses the `processor` counterparty (`market-system.ts:1253`);
  there is no separate broker counterparty in the reputation set, so the doc's
  "broker standing" is the processor standing by another name. Recorded as a
  semantic note, not a finding.
