# Stage 4 — Nightly life and deadlines

**Stage verdict: Partially functional (source-verified).**
**Evidence class: `source-verified`; historical probe behavior cited only as
`committed-artifact`.**

The futures lifecycle runs inside the market system's Night block:
expiry settlement → mark-to-market → maintenance enforcement. A margin breach
creates a `MARGIN_CALL` notice with a three-night deadline and the
`deposit_futures_margin` enabling tool; an uncured position is liquidated at the
deadline Night through the same balanced settlement helper.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| Night order is expiry → mark → maintenance | source-verified | `src/farmbench/engine/market-system.ts#createMarketSystem`, `if (clock.phase === 'night')` |
| Market system runs in the tick chain | source-verified | `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` (`markets` slot before `finance`) |
| Nightly mark stores `markCents`/`unrealizedCents` only (no cash) | source-verified | `#markFuturesToMarket`, `#futuresMarkOf` |
| Expiry auto-settles at `expiryDay` | source-verified | `#settleExpiredFutures` (expired when expiry day reached or year passed) |
| Expiry posts once | source-verified | `FUTURES-EXPIRY:<id>` onceKey; position filtered out |
| Margin call uses standing-aware floor | source-verified | `#futuresMaintenanceFloorCents` uses `COUNTERPARTY.processor` reputation |
| Cure window is 3 days | source-verified | `#FUTURES_MARGIN_CURE_DAYS = 3`; `marginCallDeadlineDay = clock.day + 3` |
| Margin-call notice has an enabling tool | source-verified | `code: 'MARGIN_CALL'`, `enablingTool: FUTURES_MARGIN_ENABLING_TOOL` = `deposit_futures_margin` |
| Cure tool exists and is registered | source-verified | `markets.ts#deposit_futures_margin`, handler → `market-system.ts#depositFuturesMargin` |
| A deposit clears the call only if equity reaches the floor | source-verified | `depositFuturesMargin` computes `equityAfter >= floorAfter` |
| Overdue position is liquidated and removed | source-verified | `#enforceFuturesMaintenance`; `futuresSettlementEntries`; position filter |
| Liquidation posting is idempotent | source-verified | onceKey `FUTURES-LIQUIDATION:<id>`; position removed; notice id `NOTICE-MARGIN-<id>` |
| Deadline is disclosed in the observation's named deadlines | source-verified | `observe-alerts.ts#namedDeadlines` pushes `futures:expiry:<id>` with `expiryYearIndex` (absolute) |
| A recovered position keeps its old deadline | source-verified | `enforceFuturesMaintenance` does `if (equity >= floor) continue` without clearing `marginCallDeadlineDay`/`marginCallYearIndex` (**FUT-06**) |
| The cure window is truncated at a year boundary | source-verified | overdue test `clock.yearIndex !== position.marginCallYearIndex || clock.day >= position.marginCallDeadlineDay` (**FUT-07**) |
| Historical seed-1 probe observed stale deadline after recovery | committed-artifact (2026-12) | `prompt_results/agent-sales-readiness-v2/futures-margin-liquidation-farmer/probes/probe-futures-margin.seed1.out` |

## End-to-end trace

| Layer | Exact tool / symbol | Behavior | Evidence |
|---|---|---|---|
| Scheduler/Night caller | `market-system.ts#createMarketSystem` (night phase) | Calls `settleExpiredFutures`, `markFuturesToMarket`, `enforceFuturesMaintenance` in that order | source-verified |
| Engine mutation | `#markFuturesToMarket` | Persists `markCents`, `unrealizedCents`, `marginFloorCents`, last-mark date | source-verified |
| Engine mutation | `#settleExpiredFutures` | `futuresSettlementEntries` with engine mark; removes position; notice `FUTURES_EXPIRY_SETTLED` | source-verified |
| Engine mutation | `#enforceFuturesMaintenance` | Raises call notice or liquidates after cure window | source-verified |
| Public cure | `deposit_futures_margin`, action `deposit_futures_margin`, phase `*` | Posts cash → margin; clears call only when equity ≥ floor | source-verified |
| Persisted state | `market.positions[].marginCallDeadlineDay`, `marginCallYearIndex`, `markCents`, `unrealizedCents` | Survives snapshots; validated by `assertFuturesPositions` | source-verified |
| Invariants | `assertFuturesPositions` (call day 1..368; year ≥ 0) | Bounds the persisted call fields | source-verified |
| Observation/alert | `state.notices` (`MARGIN_CALL`, `MARGIN_LIQUIDATION`, `FUTURES_EXPIRY_SETTLED`); `namedDeadlines` (`futures_expiry`) | Notice is actionable; deadline list carries expiry | source-verified |
| Ledger/NAV | `futuresSettlementEntries`, `computeNav` | Margin release + P&L; uncovered loss to `accounts_payable` | source-verified |

## Nightly deadline map

| Event | Timing | Disclosed where | Enabling tool |
|---|---|---|---|
| Expiry | `clock.day >= position.expiryDay` at Night (absolute year) | `namedDeadlines` (`futures_expiry`), `get_futures_positions`, `sales.marketPositions` | `close_position` (deadline row) / auto-settles at Night |
| Margin call | First Night with equity < floor | `MARGIN_CALL` notice; `sales.marketPositions.marginCallDeadlineDay` | `deposit_futures_margin` |
| Forced liquidation | Night where `day >= deadline` (or year changed) | `MARGIN_LIQUIDATION` notice | none (terminal action) |
| Daily mark | Every Night | `get_futures_positions`, observation slice | `close_position` / `deposit_futures_margin` |

## Failure-path notes

- Missing a call deadline does not crash or mint: the loss is realized once,
  margin is released, any shortfall beyond margin is booked to `accounts_payable`.
- The cure path is non-destructive for valid amounts, but an invalid amount
  returns the unregistered `INVALID_DEPOSIT` code (FUT-04, stage 8).
- A position that recovers on its own never clears the call fields (FUT-06), so
  a later dip after the old deadline liquidates it immediately.
- A call raised in late December carries `marginCallDeadlineDay` in the
  invariant-allowed range but `enforceFuturesMaintenance` treats the next
  `yearIndex` as overdue immediately (FUT-07).
- The `may take a call` marker on a recovered position (`marginCallRisk: false`
  with a stale deadline) is also what the observation shows.

## Stage findings

- **FUT-06 (Medium):** stale margin-call deadline after recovery.
- **FUT-07 (Medium):** cure window truncated at the crop-year boundary.
- **FUT-04 (High):** the cure tool's invalid-amount rejection is unregistered
  (stage 8).
