# Findings and fixes - futures position

Re-ranked from current source. Prior audit IDs are cross-checked; FUT-01 (standing-aware
readout floor), FUT-02 (cross-year expiry deadline) and FUT-03 (underscore constants) are
resolved in current code and are not re-reported as open.

Counts: Critical 0, High 1, Medium 3, Low 3.

---

## FUT-04 - High - Same-day open/close/open reuses a futures position id

**Where:** `src/farmbench/tools/registry/markets.ts` `buy_futures`, id construction
`FUT-${yearIndex}-${day}-${String((market.positions?.length ?? 0) + 1).padStart(3,'0')}`
(line ~1202).

**Why it matters:** the suffix is the live array length, not a sequence. Open A (001),
open B (002), close A, open C -> C is 002, duplicating B. Consequences:
`close_position` and `deposit_futures_margin` resolve the first matching id, so the second
same-id position cannot be addressed directly; `postExchangeFee` is once-keyed
`futures-exchange-fee:<id>:open`, so C's exchange fee is silently zero; and a later
liquidation of both positions appends two `NOTICE-MARGIN-<id>` notices, which fails the
notice-uniqueness invariant (`src/farmbench/engine/state/invariants.ts#assertUniqueIds`) and
invalidates the state at the next phase boundary. Futures positions are not covered by
`assertMarket`, so nothing catches the duplicate earlier.

**Fix:** allocate the suffix from a monotonic authority. Either add
`futuresIdSequence` to `MarketState` (like `workOrderIdSequence`) and increment it, or scan
existing ids for the maximum numeric suffix and add one. Never derive identity from
`positions.length`.

**Positive regression:** same day: open A, open B, close A, open C. Assert three distinct
ids exist over time, C is closable and C's `feeCents` is > 0.
**Negative regression:** after any open, assert `new Set(market.positions.map(p=>p.id)).size
=== market.positions.length`; replay the same open twice and assert the second exchange fee
posting is the only once-keyed suppression (same id, same side).

---

## FUT-05 - Medium - Observation slice's maintenance floor disagrees with the settlement authority

**Where:** `src/farmbench/engine/observe-views.ts` market-positions slice (~lines 980-996).

**Why it matters:** the slice computes
`maintenanceFloor = round(entryPriceCents * quantityBu * FUTURES_MAINTENANCE_MARGIN_RATE)`
and `marginCallRisk = marginCents + unrealizedCents < maintenanceFloor`. The Night pass and
`get_futures_positions` use `futuresMaintenanceFloorCents(state, position, markCents)`, which
prices the **current mark** and widens for low standing. The slice can therefore say
"safe" while a call is imminent (or the reverse), and it never sees the standing uplift.
The same row repeats the whole `margin` ledger balance as `marginAssetCents`, which can be
read as that position's margin.

**Fix:** call `futuresMaintenanceFloorCents(state, position, markCents)` for the floor;
keep `marginAssetCents` as a top-level slice total (or label it `totalMarginAssetCents`)
rather than per-position.

**Positive regression:** low processor standing, mark far above entry, position below the
standing-aware floor: slice `marginCallRisk` must be true.
**Negative regression:** high standing, mark below entry, equity above the widened floor:
slice `marginCallRisk` must be false and equal the `get_futures_positions` result for the
same state.

---

## FUT-06 - Medium - Margin-call deadline is never cleared and can exceed day 365

**Where:** `src/farmbench/engine/market-system.ts#enforceFuturesMaintenance` (~lines
1379-1414).

**Why it matters:** once a call is set, `equity >= floor` just `continue`s; the deadline
stays on the position even after the mark recovers. If the mark later dips again after the
old deadline, the position is liquidated immediately with no fresh cure window. Also
`marginCallDeadlineDay = clock.day + FUTURES_MARGIN_CURE_DAYS` can be 366-368, and the
notice says "deposit margin by day 367", which is not a valid crop-year day (the year-index
comparison happens to make it overdue on the next year's first night, but the published
instruction is wrong).

**Fix:** when `equity >= floor`, strip `marginCallDeadlineDay` and `marginCallYearIndex`
(the same `cleared` shape `depositFuturesMargin` already uses). Compute the deadline as an
absolute ordinal `(yearIndex*365 + day + 3)` and wrap it back to `{yearIndex, day}` for both
storage and the notice text. Optionally expose the call in `namedDeadlines`.

**Positive regression:** call on day 10, mark recovers on day 11, dips again on day 20: a new
call with deadline day 23 is issued.
**Negative regression:** call on day 364: notice publishes year+1 day 2 (not day 367), and
no liquidation happens before that day.

---

## FUT-07 - Medium - Futures default is not remembered and the floor reads the wrong counterparty

**Where:** `src/farmbench/engine/market-system.ts#futuresMaintenanceFloorCents` (line
~1253) and `#enforceFuturesMaintenance` liquidation branch (~line 1417);
`src/farmbench/engine/reputation.ts#COUNTERPARTY`.

**Why it matters:** there is no broker/exchange counterparty. The maintenance floor applies
`getReputationScore(state, COUNTERPARTY.processor)` - the meat processor's standing - to a
futures margin term. Conversely, when a forced liquidation realizes a loss beyond posted
margin (an `accounts_payable` shortfall), no `recordDefaultReputation` call is made, so the
default is not remembered anywhere. The value is persisted (not caller-forged), so this is a
wrong-authority/incompleteness finding, not a trust-boundary break.

**Fix:** add `broker: 'broker'` to `COUNTERPARTY`; use it in
`futuresMaintenanceFloorCents`; on liquidation with `marginCents + unrealized < 0`, call
`recordDefaultReputation(next, COUNTERPARTY.broker, -(marginCents + unrealized))` and store
the result.

**Positive regression:** broker standing 30 widens the floor versus standing 50; a
liquidation with a 50,000c shortfall drops broker standing by 25 and the drop is persisted.
**Negative regression:** a liquidation with no shortfall leaves broker standing unchanged;
an unrelated processor sale does not change the futures floor.

---

## FUT-08 - Low - Legacy ornamental expiry strands margin on the ledger

**Where:** `src/farmbench/engine/market-system.ts#settleExpiredFutures` (~lines 2014-2035
and the final filter at ~2077-2086).

**Why it matters:** the ornamental branch appends a rejection notice and `continue`s, but
the position id is still in `expiredIds`, so the final filter removes it without releasing
`marginCents`. The margin ledger asset remains forever (counted at par by NAV) while no
position exists to close, deposit or liquidate. Current opens reject flowers, so this is a
legacy-state path only.

**Fix:** in the ornamental branch, post a balanced margin release (debit `cash`, credit
`margin` for `position.marginCents`) and do not add the id to the removal set until that
posting succeeds; or keep the position and re-notify rather than delete it.

**Positive regression:** seed a legacy flower position with 10,000c margin: after expiry the
margin account is 0 and cash increased by 10,000c.
**Negative regression:** a bushel position settles exactly as today; a repeated Night does
not post the release twice (once-key it).

---

## FUT-09 - Low - `marginFloorCents` is persisted but undeclared and unread

**Where:** `src/farmbench/engine/market-system.ts#markFuturesToMarket` (~line 1983) writes
`marginFloorCents`; `src/farmbench/engine/markets.ts#FuturesPosition` does not declare it and
no reader consumes it (`get_futures_positions` recomputes the floor).

**Why it matters:** a persisted field outside the type contract is invisible state that can
drift from the recomputed authority and survive round trips unvalidated.

**Fix:** either declare `marginFloorCents?: number` on `FuturesPosition` and read it (then
assert it equals the recomputed floor in an invariant), or stop writing it in
`markFuturesToMarket` and keep `futuresPositionMarks` as the read-only report.

**Positive regression:** persisted floor equals `futuresMaintenanceFloorCents` for the same
mark immediately after a Night.
**Negative regression:** a corrupt persisted floor is rejected by an invariant (if kept) or
absent from state (if removed); the readout still returns the correct floor.

---

## FUT-10 - Low - Observation row points at `buy_futures` for an open position

**Where:** `src/farmbench/engine/observe-views.ts` (~line 999).

**Why it matters:** for an existing position the actionable next tools are
`close_position` or `deposit_futures_margin`; advertising `buy_futures` sends the agent to
open more exposure instead of managing the existing one.

**Fix:** `enablingTool: position.marginCallDeadlineDay !== undefined ?
'deposit_futures_margin' : 'close_position'`.

**Positive regression:** a position under a margin call reports `deposit_futures_margin`.
**Negative regression:** a healthy position reports `close_position`; no row reports
`buy_futures`.
