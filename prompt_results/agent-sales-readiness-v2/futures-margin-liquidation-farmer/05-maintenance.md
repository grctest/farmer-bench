# 05 — Maintenance

Does `enforceFuturesMaintenance` trigger a margin call and forced `close_position` at the right threshold?

## What works

- `enforceFuturesMaintenance` (`src/farmbench/engine/market-system.ts:1418`) runs every Night after `markFuturesToMarket` (`market-system.ts:576`).
- For each open position it computes `equity = marginCents + unrealized`, the standing-adjusted floor `futuresMaintenanceFloorCents` (`market-system.ts:1308`; 6% × mark notional × `(1 + (50 − standing)/500)`, so a low-reputation broker raises the floor), and breaches when `equity < floor`.
- A breach opens a call with `marginCallDeadlineDay = clock.day + FUTURES_MARGIN_CURE_DAYS` (3) and `marginCallYearIndex`, and emits the `MARGIN_CALL` notice with `enablingTool: 'deposit_futures_margin'`.
- `deposit_futures_margin` (`tools/registry/markets.ts:1846` → `depositFuturesMargin`, `market-system.ts:1325`) checks internal cash, posts margin debit / cash credit, and clears the call only when the post-deposit equity reaches the floor.
- After the deadline the position is liquidated: `futuresSettlementEntries(position.marginCents, unrealized)` posts balanced P&L to cash/margin/marketing (and accounts payable when the loss exceeds margin) with onceKey `FUTURES-LIQUIDATION:<id>`; the position is removed and a `MARGIN_LIQUIDATION` notice is emitted.

## Seed-1 probe evidence

- **Call at the right threshold** (day 5): `FUT-0-1-001` mark 474 × 8,000 = 3,792,000; 6% floor = 227,520; equity = 296,320 − 88,000 = 208,320 < 227,520 → `MARGIN_CALL`, deadline 7, `enablingTool: deposit_futures_margin`.
- **Cure**: on day 5 the probe deposited 19,201c (floor − equity + 1). `marginCents` became 315,521, the deadline cleared, and the ledger margin matched the open-position margin.
- **Re-call and forced liquidation**: `FUT-0-1-001` re-breached on day 6 (deadline 8) and was liquidated in the Night of day 8; the probe saw the liquidation on day 9 with balanced entries (cash +187,521, margin −315,521, marketing −128,000) and `onceKey: 'FUTURES-LIQUIDATION:FUT-0-1-001'`.
- **Once-only**: the onceKey makes a Night replay a no-op (`assertLedgerBalanced` and a single liquidation entry).

## What is broken

### F-01 (High) — A recovered position keeps its old margin-call deadline

`enforceFuturesMaintenance` returns immediately when `equity >= floor` without clearing `marginCallDeadlineDay`/`marginCallYearIndex` (`market-system.ts:1441`). If the mark recovers above maintenance, the deadline stays persisted; a later dip after that date is treated as already overdue and the position is liquidated **without a new margin call or cure window**.

Seed-1 probe: `FUT-0-5-005` recovered on day 8 (`marginCallRisk: false`, equity 197,520 > floor 172,440) but still carried `marginCallDeadlineDay: 9` through day 15; the probe logged `STALE_MARGIN_DEADLINE_ON_RECOVERED_POSITION`. An isolated engine replay (market system Night calls) confirmed the same position liquidates immediately on the next post-deadline dip with only the old `MARGIN_CALL` notice on record.

**Fix:** clear both fields whenever `equity >= floor`:
```ts
const { marginCallDeadlineDay: _d, marginCallYearIndex: _y, ...cleared } = position;
```
and replace the position in `next.market.positions` (mirroring `depositFuturesMargin`). Also clear them in `markFuturesToMarket` when the live mark is above the floor.

### F-02 (Medium) — The cure window is truncated across the year boundary

The overdue test is:
```ts
clock.yearIndex !== position.marginCallYearIndex || clock.day >= position.marginCallDeadlineDay
```
(`market-system.ts:1442`-`:1444`). A call issued on day 365 sets `marginCallDeadlineDay = 368` (allowed by the invariant; `invariants.ts:2115`), but on year 1 day 1 the year-index mismatch makes it overdue immediately. Isolated replay: call at year 0 day 365 (deadline 368) → liquidated at year 1 day 1 instead of year 1 day 3, two days early.

**Fix:** compare absolute ordinals (`yearIndex * 365 + day >= marginCallYearIndex * 365 + marginCallDeadlineDay`) rather than using the year mismatch as an immediate overdue signal.

### F-05 (Low) — Forced liquidation and expiry omit the close-side exchange fee

`close_position` charges `postExchangeFee` on the close side (`markets.ts:1808`); `enforceFuturesMaintenance` and `settleExpiredFutures` do not. `lat.md/events-markets.md` says each traded futures side pays `EXCHANGE_FEE_BPS` on open, close and roll. A forced liquidation is a close side; the missing fee is small but inconsistent.

**Fix:** call `postExchangeFee` with a stable `futures-exchange-fee:<id>:liquidate` / `:expiry` onceKey when settling those paths.

### F-06 (Low) — `buy_futures` accepts a declared price argument silently

The agent-facing schema declares `priceCentsPerBu`; the handler never reads it and the dispatcher does not echo it because it is not in `REJECTED_PRICE_ARG_KEYS`. The engine quote still wins, so this is a transparency defect, not a pricing exploit.

## Evidence

- Source: `src/farmbench/engine/market-system.ts#enforceFuturesMaintenance`, `#depositFuturesMargin`, `#futuresMaintenanceFloorCents`, `#FUTURES_MARGIN_CURE_DAYS`; `src/farmbench/tools/registry/markets.ts#deposit_futures_margin`.
- Probe: `MARGIN_CALL_OBSERVATION`, `MARGIN_CALL_CURED_BY_DEPOSIT`, `DAY_8_SNAPSHOT`, `FORCED_LIQUIDATION`, `STALE_MARGIN_DEADLINE_ON_RECOVERED_POSITION`, `YEAR_END`.
- Isolated replays for F-01 and F-02 (same engine seed 1) are described above; the stale-deadline condition is also in the captured probe output.
- Docs: `lat.md/events-markets.md#Contracts and futures`, `lat.md/finance.md`, `lat.md/finance-night.md#Settlement trust boundaries`.

