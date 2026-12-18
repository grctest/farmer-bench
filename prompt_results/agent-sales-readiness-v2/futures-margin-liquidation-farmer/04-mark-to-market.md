# Stage 4 — Mark-to-market

Does `futuresSettlementEntries` post a real P&L entry each night from the live close?

## What the docs promise

`lat.md/finance.md` (line 33): `nightlyPositionMarks` reports one
`{positionId, pnlCents, marginBalanceCents, marginFloorCents}` row per futures and open
option position; `markFuturesToMarket` and `markOptionsToMarket` persist the same P&L and
maintenance floor, "so the nightly mark reconciles to the single close or expiry posting
instead of double-counting it". `lat.md/events-markets.md`: a losing hedge posts a
balanced ledger entry instead of an exception; futures are cash-settled at expiry.

## What the code does

`src/farmbench/engine/market-system.ts#markFuturesToMarket` (lines 1963–1985) writes
`markCents`, `unrealizedCents`, `marginFloorCents`, `lastMarkYearIndex` and `lastMarkDay`
onto each position. It posts **nothing** to the ledger and moves **no cash**.

`futuresSettlementEntries` is called only at:

- voluntary close: `src/farmbench/tools/registry/markets.ts#close_position` line 1333;
- roll: `src/farmbench/tools/registry/advanced-systems.ts#roll_futures` line 1695;
- expiry: `src/farmbench/engine/market-system.ts#settleExpiredFutures` lines 2018, 2063;
- forced liquidation: `src/farmbench/engine/market-system.ts#enforceFuturesMaintenance`
  line 1402.

There is no nightly call. The mark-to-market report helper
`nightlyPositionMarks` (`market-system.ts` line 1947, built from
`futuresPositionMarks` line 1870 and `optionPositionMarks` line 1924) has **no
production caller**: a repo-wide search finds only `tests/unit/engine/enh-lending-desk.test.ts`.
It is named in `lat.md/finance.md` as the nightly report but is dead outside tests.
(See F8.)

## NAV does not see the mark

`src/farmbench/engine/scoring.ts#rawNavSums` reads
`margin = futuresMarginAssetCents(state)` (line 819), i.e. the ledger `margin` balance at
par, and `FORCED_LIQUIDATION_HAIRCUTS.margin` is `1` (line 1069). No bucket carries
unrealized futures P&L.

Seed-1 probe (1,000 bu long, entry 502c, margin 40,160c):

```
at entry 500      | nav 22564950 | margin bucket 40160 | mark 502 | unrealized 0       | equity 40160
spot crashed to 50| nav 22564950 | margin bucket 40160 | mark 50  | unrealized -452000 | equity -411840
```

The NAV is byte-identical while the position's equity is −411,840c. A losing position can
be kept open (by depositing margin or by choosing an expiry in the next crop year) and the
score never sees the loss; a winning position is equally invisible until it is closed.
The forced-liquidation basis has the same blind spot, so a bankrupt terminal state still
counts the full margin at par.

## What works

- The mark is persisted and observable (`get_futures_positions`, the
  `marketPositions` observation slice), and it is the same `futuresMarkPriceCents`
  authority the curve and `close_position` use.
- Realized P&L is booked once, at close/expiry/liquidation, so there is no double count
  between mark and settlement.
- The mark is deterministic (same query, same day) and survives save/load.

## What is broken

1. **The mark never reaches NAV.** `margin` at par ignores unrealized P&L in both
   bases. (F3; probe above.)
2. **`nightlyPositionMarks` is dead.** (F8.)
3. **Unrounded readout.** `get_futures_positions` computes
   `(mark − entry) × quantityBu` without `Math.round` (`quotes.ts` lines 697–700), while
   every settlement path rounds; fractional bushels can make the book disagree with cash
   by a cent. (F15.)

## Fix

- Either post nightly variation margin (debit/credit `margin` against `marketing` or
  `other_income`) so `margin` equals equity, or add a signed `futuresUnrealizedCents`
  NAV bucket fed by `nightlyPositionMarks` and apply it in both holding and forced
  bases. The smallest correct fix for scoring is the signed bucket.
- Give `nightlyPositionMarks` a real consumer (observation, `get_nav_breakdown`, or the
  score card) or delete it and fix the doc reference.
- Round the readout with `Math.round`.
