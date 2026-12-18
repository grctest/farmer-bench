# Stage 5 — Maintenance margin and forced liquidation

Does `enforceFuturesMaintenance` trigger a margin call and forced close at the right
threshold?

## What the docs promise

`lat.md/events-markets.md`: 8% initial, 6% maintenance, "so an ordinary adverse move
reaches a call"; `futuresMaintenanceFloorCents` "widens the floor for a low-standing
broker so reputation cannot defer a call". `lat.md/finance-night.md` (Settlement trust
boundaries): `depositFuturesMargin` adds a margin top-up before liquidation. The
`deposit_futures_margin` tool description promises the deposit cures a call "before the
forced-liquidation deadline", and `market-system.ts`'s comment says a token deposit
"must not restart the liquidation clock".

## What the code does

`src/farmbench/engine/market-system.ts#createMarketSystem` Night sequence
(lines 549–558) runs `settleExpiredFutures` → `markFuturesToMarket` →
`enforceFuturesMaintenance` → limit orders → options. `enforceFuturesMaintenance`
(line 1341, private) computes

```
equity = marginCents + round((mark − entry) × quantityBu × direction)
floor  = futuresMaintenanceFloorCents(state, position, mark)
overdue = marginCallDeadlineDay !== undefined &&
          (clock.yearIndex !== marginCallYearIndex || clock.day >= marginCallDeadlineDay)
```

On a first breach it stamps `marginCallDeadlineDay = day + 3`
(`FUTURES_MARGIN_CURE_DAYS = 3`) and emits `NOTICE-MARGIN-CALL-<id>-<year>-<day>` with
`enablingTool: deposit_futures_margin`. After the deadline it posts
`futuresSettlementEntries(marginCents, unrealized)` and removes the position with a
`MARGIN_LIQUIDATION` notice.

### Probe A — call and liquidation are live and balanced

Seed 1, long 100 bu at 502c, day 30, margin 4,016c, spot crashed to 50c:

```
night 31 | call:34 | margin 4016 | AP 0     | MARGIN_CALL
night 32 | call:34 | margin 4016 | AP 0
night 33 | call:34 | margin 4016 | AP 0
night 34 | pos gone | margin 0 | AP 41184 | MARGIN_CALL,MARGIN_LIQUIDATION
```

The ledger stayed balanced on every night (`assertLedgerBalanced`), and cash was
unchanged because the loss exceeded posted margin. The threshold is reachable: the
breach point is a ≈2.13% adverse move for a long and ≈1.89% for a short, reachable within
a couple of daily moves at the published 1.2% crop daily volatility plus seasonal drift.

### Probe B — a call cured by the market is never cleared

Crash on night 31 → `call:34`; spot recovers to 500c on nights 32 and 33 → the position is
above maintenance but the book still shows `call:34`; spot dips again on night 35 →
immediate `MARGIN_LIQUIDATION`, no fresh call and no new cure window:

```
crash night31          | call:34 | MARGIN_CALL
recovered night32      | call:34
recovered night33      | call:34
dip after deadline n35 | pos gone | MARGIN_CALL,MARGIN_LIQUIDATION
```

`enforceFuturesMaintenance`'s `if (equity >= floor) continue;` (line 1363) leaves the call
fields untouched. Only `depositFuturesMargin` clears them. (F9.)

### Probe C — deposit cures against a stale mark

`depositFuturesMargin` uses `position.markCents ?? live` (lines 1297–1306). Because
`markFuturesToMarket` writes `markCents` every Night, the stored mark is always one day
old during the day. Seed 1, short 100 bu at 502c: night 31 marks 602c → call; live price
then moves to 702c; a 9,600c deposit was accepted and **cleared the call** although live
equity was −6,384c against a live floor of 4,212c. The stated guarantee ("only cures when
equity actually reaches the floor") is false against the live quote. (F13.)

### Other defects

- **Wrong standing authority.** The floor's reputation factor reads
  `COUNTERPARTY.processor` (`market-system.ts` line 1237), the livestock processor,
  because no futures broker counterparty exists in `reputation.ts#COUNTERPARTY`. The
  docs say "broker". Livestock processing outcomes therefore move futures margin
  requirements. (F14.)
- **Year-boundary deadline.** `deadline = day + 3` can exceed 365, but the overdue test
  uses `clock.yearIndex !== marginCallYearIndex`, so a call on day 364 is treated as
  overdue on day 1 of the next year instead of day 2. (F17.)
- **Duplicate notice ids.** Two positions sharing an id (stage 2) that both breach on the
  same Night emit the same `NOTICE-MARGIN-CALL-<id>-<year>-<day>` (and
  `NOTICE-MARGIN-<id>`) twice; `assertUniqueIds` checks notice ids at Night close
  (`invariants.ts`, line 1394), so this can turn into a `HARNESS_ERROR` crash. (F2.)
- **No margin-call amount in the positions tool.** `get_futures_positions` publishes
  floor and P&L but not `marginCallAmountCents`/`marginCallRisk`; the observation slice
  does. (F15.)

## What works

- Calls and forced liquidation are live on the Night path, reachable at ordinary
  volatility, idempotent on replay (the position is removed), and balanced.
- The call notice names the curing tool, and the cure window is real for positions that
  stay below the floor.
- `deposit_futures_margin` is phase `*`, so it is callable at Night.

## Fix

- Clear `marginCallDeadlineDay`/`marginCallYearIndex` whenever `equity >= floor`
  (optionally emitting `MARGIN_CALL_CLEARED`).
- Always recompute `futuresMarkPriceCents` in `depositFuturesMargin`; never read the
  stored mark for a cure decision.
- Add a dedicated `futuresBroker` counterparty (or use neutral 50) for the floor.
- Store the deadline as an absolute day (`absoluteRunDay`) instead of day + year.
- Fix the id sequence and add futures ids to the uniqueness invariant.
- Publish `marginCallAmountCents`/`marginCallRisk` in `get_futures_positions`.
