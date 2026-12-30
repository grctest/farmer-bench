# Stage 3 — Maintenance floor and margin call

Scope: `futuresMaintenanceFloorCents` applies the standing-aware floor and
triggers a call only when equity is below it.

## Result — Partially functional (`source-verified`)

## End-to-end trace

| Element | Evidence |
|---|---|
| Public tool | no direct command; the call appears as a `MARGIN_CALL` notice and in `get_futures_positions` / `Observation.sales.marketPositions` |
| Handler | `enforceFuturesMaintenance` (`src/farmbench/engine/market-system.ts:1418-1515`, internal) |
| Mutation | computes `equity = marginCents + unrealized`; `floor = futuresMaintenanceFloorCents(next, position, mark)`; if `equity < floor` and no deadline, sets `marginCallDeadlineDay = clock.day + FUTURES_MARGIN_CURE_DAYS` (3), `marginCallYearIndex`, and pushes a `MARGIN_CALL` notice with `enablingTool: FUTURES_MARGIN_ENABLING_TOOL` (`deposit_futures_margin`) |
| Night caller | `createMarketSystem` (`market-system.ts:576`) immediately after `markFuturesToMarket` |
| Floor authority | `futuresMaintenanceFloorCents` (`market-system.ts:1308-1318`): `notional × 0.06 × (1 + (50 − standing)/500)`; standing is processor reputation; neutral 50 → 1.0 |
| Observation | notice (`MARGIN_CALL`) is in `state.notices`; `get_futures_positions` and `Observation.sales.marketPositions` publish `maintenanceFloorCents`, `equityCents`, `marginCallRisk`, `marginCallAmountCents`, `marginCallDaysLeft` |
| Ledger effect | none at call time; liquidation posts through `futuresSettlementEntries` |
| Symbols | `futuresMaintenanceFloorCents`, `enforceFuturesMaintenance`, `FUTURES_MARGIN_CURE_DAYS`, `FUTURES_MARGIN_ENABLING_TOOL` |
| Evidence class | `source-verified` |

## Gate check

| Gate | Result |
|---|---|
| Exposed | Pass — the floor is published by the position readouts and the notice names the cure tool |
| Reachable | Pass — an adverse mark below the standing-aware floor opens a call |
| Effective | Pass — the floor is computed from state reputation and engine mark; no caller amount |
| Observable and recoverable | Partial — `FMN-07` wrong readout enabling tool; `FMN-06` observation slice can be pruned; notice itself is present |
| Repeatable | Pass — one notice/deadline while below floor (guarded by `marginCallDeadlineDay === undefined`) |
| Correct deadline | **Fail** — `FMN-04` (year-boundary truncation) and `FMN-03` (deadline survives a recovery) |

## Defects observed

- **FMN-03 (Medium):** when `equity >= floor` the loop `continue`s without
  clearing `marginCallDeadlineDay`/`marginCallYearIndex`. A position that
  recovers then dips again after the old date is liquidated without a fresh
  call or window (`market-system.ts:1441-1442`).
- **FMN-04 (Medium):** `overdue` treats any `clock.yearIndex !==
  marginCallYearIndex` as overdue. A day-365 call stores deadline 368 (allowed
  by `invariants.ts:2115`) but liquidates at year 1 day 1 instead of day 3
  (`market-system.ts:1443-1445`).
- **FMN-07 (Low):** `get_futures_positions` always advertises `close_position`;
  the observation slice always advertises `buy_futures` (`quotes.ts:753`,
  `observe-views.ts:1948`). Neither names `deposit_futures_margin` when a call
  is live.
- **FMN-08 (Medium):** the observation slice uses persisted `unrealizedCents`
  when present while `markCents` and `maintenanceFloorCents` are recomputed
  live, so `equityCents`/`marginCallRisk` can be stale intraday
  (`observe-views.ts:1853-1868`).
