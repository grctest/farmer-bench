# Findings and fixes

Re-derived on 2026-12-29 from current source for the futures
margin-night-call-to-solvency seam. Evidence class: `source-verified` for every
finding. No runtime probe was run.

Resolved items not re-reported: `deposit_futures_margin` is exposed
(`tools/registry/markets.ts:1846`), the Night mark runs once per position, the
floor is standing-aware, settlement entries carry an `accounts_payable` leg,
and expiry/close cannot double-post.

## Severity summary

| Id | Severity | Finding |
|---|---|---|
| FMN-02 | High | `INVALID_DEPOSIT` is unregistered; a rejected cure becomes `HARNESS_ERROR` |
| FMN-03 | Medium | A recovered position keeps its stale margin-call deadline |
| FMN-04 | Medium | The cure window is truncated across the crop-year boundary |
| FMN-05 | Medium | Margin deposits have no idempotency; a duplicate posts twice |
| FMN-06 | Medium | The bounded sales observation can prune `marketPositions` |
| FMN-08 | Medium | The observation slice mixes a live mark with stale persisted P&L |
| FMN-09 | Medium | Open futures margin is excluded from covenant current assets |
| FMN-07 | Low | Position readouts name the wrong enabling tool for a live call |
| FMN-10 | Low | No payable-wall row for margin calls or `accounts_payable` |
| FMN-11 | Low | `nightlyPositionMarks` has no live caller |
| FMN-12 | Low | `buy_futures` defaults `deliveryDay` to today (same-Night expiry) |
| FMN-13 | Low | `quantityBu` accepts fractional bushels |
| FMN-14 | Low | No unit test covers `deposit_futures_margin` or the cure-window edges |

---

## FMN-02 (High) — `INVALID_DEPOSIT` becomes a harness fault

`depositFuturesMargin` (`src/farmbench/engine/market-system.ts:1352`) returns
`{ ok: false, code: 'INVALID_DEPOSIT' }` when the amount is not a positive safe
integer or exceeds cash. The registry passes that code straight through
(`tools/registry/markets.ts:1861-1874`). `INVALID_DEPOSIT` is not in
`src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES`; the dispatcher
(`runner/dispatcher.ts:1615-1628`) rewrites an unregistered code to
`HARNESS_ERROR` with `harness: true`, and the provider session
(`providers/session.ts:1279`) ends the day with `agent_failure`/`harness_error`.
A stale cure amount therefore makes the attempt non-rankable instead of giving
the agent a retry.

**Fix:** add `INVALID_DEPOSIT` to `TOOL_RESULT_CODES` (and to
`DOMAIN_REJECTION_CODES` so it is a domain refusal), or change
`depositFuturesMargin` to return the registered `INVALID_AMOUNT`; extend the
result-code parity sweep (`tests/unit/tool-result-codes.test.ts` or equivalent).

**Positive regression:** call `deposit_futures_margin` with `amountCents` above
cash; assert `code` is a registered code, `harness !== true`, and state is
unchanged.
**Negative regression:** assert every literal `depositFuturesMargin` can return
satisfies `isKnownToolCode`, so an unregistered literal fails the build.

---

## FMN-03 (Medium) — Stale margin-call deadline after recovery

`enforceFuturesMaintenance` (`market-system.ts:1441-1442`) `continue`s when
`equity >= floor` without clearing `marginCallDeadlineDay`/`marginCallYearIndex`.
A position that was called, then recovers above the floor, keeps its old date; a
later dip after that date satisfies `overdue` and liquidates immediately with no
new call or three-day window.

**Fix:** in the `equity >= floor` branch, when a deadline is present, rebuild
the position without the call fields and store it in `next.market.positions`.

**Positive regression:** open a position, force a call, recover the mark above
the floor for a Night, assert `marginCallDeadlineDay` is absent; then force a new
breach and assert a fresh deadline (`clock.day + 3`) and a new `MARGIN_CALL`.
**Negative regression:** while equity stays below the floor, assert the same
deadline is never re-armed on successive Nights.

---

## FMN-04 (Medium) — Cure window truncated at the crop-year boundary

The overdue test (`market-system.ts:1443-1445`) treats any
`clock.yearIndex !== position.marginCallYearIndex` as overdue. A day-365 call
sets deadline 368 (the invariant at `state/invariants.ts:2115` allows up to
365 + 3), but at year 1 day 1 the year mismatch liquidates it immediately.

**Fix:** compare absolute ordinals
(`clock.yearIndex * 365 + clock.day >= (marginCallYearIndex ?? clock.yearIndex) * 365 + marginCallDeadlineDay`).

**Positive regression:** call at year 0 day 365 (deadline 368); assert no
liquidation at year 1 day 1 or day 2 and liquidation at day 3.
**Negative regression:** a call still below the floor at its absolute deadline
liquidates exactly once on that Night.

---

## FMN-05 (Medium) — Duplicate margin deposit posts twice

`depositFuturesMargin` calls `postLedgerEntry` (`market-system.ts:1363`)
without a `onceKey`, and the tool accepts no idempotency argument. Two identical
`deposit_futures_margin` calls post two cash transfers and raise `marginCents`
twice, so the seam does not meet the "duplicate deposit posts nothing" gate.

**Fix:** accept an optional `depositId`/`onceKey` on the tool and pass
`FUTURES-DEPOSIT:<positionId>:<depositId>` to `postLedgerEntry`, or reject a
repeat when the position has no live call and the equity already clears the
floor.

**Positive regression:** two calls with the same `depositId`; the second returns
`OK` without adding a posting or margin.
**Negative regression:** two calls with different ids (or none) post two distinct
transfers and both appear in the journal.

---

## FMN-06 (Medium) — Observation prunes the live margin-risk slice

`SALES_SLICE_FLOOR` (`src/farmbench/engine/observe-views-slices.ts:153-162`)
does not include `marketPositions`, and `SALES_SLICE_PRUNE_ORDER` drops it after
almost every other slice once the 900-character budget is exceeded
(`observe-views-slices.ts:116-185`). The notice still discloses the call, but the
structured `marginCallRisk` / `marginCallAmountCents` surface can vanish.

**Fix:** add `'marketPositions'` to `SALES_SLICE_FLOOR`, or publish a compact
non-budgeted futures summary on `Observation`.

**Positive regression:** construct an observation with many populated slices
plus a called position; assert `marketPositions` survives and reports
`marginCallRisk: true`.
**Negative regression:** with no open positions, assert the slice stays absent
rather than being fabricated.

---

## FMN-08 (Medium) — Observation mixes live mark with stale P&L

`buildSalesObservationSlices` (`observe-views.ts:1853-1868`) sets
`unrealizedCents = position.unrealizedCents ?? round(...)`. Because
`markFuturesToMarket` persists `unrealizedCents` at Night, the daytime readout
shows a live `markCents` and `maintenanceFloorCents` beside last Night's
`equityCents`, `marginCallRisk`, and `liquidationPriceCents`.

**Fix:** always derive `unrealizedCents` from the live `markCents`, or use the
persisted mark for both fields.

**Positive regression:** mark at 500, change the quote intraday, build the
observation, and assert `unrealizedCents` matches `(mark − entry) × qty`.
**Negative regression:** an unmarked position still reports zero unrealized.

---

## FMN-09 (Medium) — Open margin excluded from covenant current assets

`covenantInputs` (`src/farmbench/engine/lender.ts:1133-1145`) omits the `margin`
ledger asset from `currentAssetsCents`. Posting margin reduces cash and
increases `margin`, so working capital and the current ratio fall purely because
cash moved into market collateral.

**Fix:** add `accountBalanceCents(state.ledger, 'margin')` to
`currentAssetsCents`.

**Positive regression:** post 100,000c of margin and assert working capital is
unchanged; a covenant decision computed before/after a margin deposit is equal.
**Negative regression:** a genuine cash expense still lowers working capital.

---

## FMN-07 (Low) — Readouts name the wrong enabling tool

`get_futures_positions` returns `enablingTool: 'close_position'`
(`tools/registry/quotes.ts:753`) even on an empty book or a live call, and the
observation slice returns `enablingTool: 'buy_futures'`
(`observe-views.ts:1948`) for every open position. With a live call, the next
needed tool is `deposit_futures_margin`.

**Fix:** derive the readout's enabling tool from state: when any position has
`marginCallDeadlineDay`, return `deposit_futures_margin`; on an empty book
return `buy_futures`; otherwise `close_position`.

**Positive regression:** a position under a call reports
`deposit_futures_margin`; an empty book reports `buy_futures`.
**Negative regression:** a position with no call still reports `close_position`.

---

## FMN-10 (Low) — No payable-wall discovery for a call or payable

`upcomingNamedDeadlines` (`tools/registry/finance.ts:267-305`) publishes
`futures_expiry:<id>` only; `upcomingObligationItems`
(`engine/finance/obligations-night.ts:66`) does not read `accounts_payable` and
no public tool debits it. A cash-strapped cure or an uncovered loss is
undiscoverable in the obligation wall.

**Fix:** add `futures_margin_call:<id>` (deadline, `deposit_futures_margin`) to
the deadline builder and a payable row for the ledger's `accounts_payable`
balance.

**Positive regression:** a called position appears in `get_upcoming_obligations`
with `deposit_futures_margin`.
**Negative regression:** no row appears when the book is healthy and
`accounts_payable` is zero.

---

## FMN-11 (Low) — `nightlyPositionMarks` has no live caller

`lat.md/finance.md#Night settlement` names
`src/farmbench/engine/market-system.ts#nightlyPositionMarks`, but its only
callers are `tests/unit/engine/enh-lending-desk.test.ts`. The live seam uses
`markFuturesToMarket` plus the readouts.

**Fix:** feed the observation slice from `nightlyPositionMarks` or remove it
from the published map.

**Positive regression:** the documented helper is exercised by a live path, or
the doc no longer cites a test-only symbol.
**Negative regression:** no production import is added solely for the test.

---

## FMN-12 (Low) — `buy_futures` defaults to same-Night expiry

`buy_futures` defaults `deliveryDay` to `state.clock.day`
(`tools/registry/markets.ts:1678`). `settleExpiredFutures` then sees
`clock.day >= expiryDay` on the same Night and cash-settles the position at
entry mark (flat, minus fees), so a caller who omits `deliveryDay` gets no
hedge.

**Fix:** default `deliveryDay` to the next available contract day (e.g.
`Math.min(365, clock.day + 1)` or the next deferred row of the curve).

**Positive regression:** omitting `deliveryDay` leaves a live position after the
next Night.
**Negative regression:** an explicit same-day delivery still expires that Night.

---

## FMN-13 (Low) — Fractional bushels accepted

`buy_futures` validates only `Number.isFinite(quantityBu) && quantityBu > 0`
(`markets.ts:1654`), so fractional contracts are allowed. Notional/margin
rounding is safe but the contract unit is bushels.

**Fix:** require `Number.isSafeInteger(quantityBu)` (or a documented contract
size).

**Positive regression:** `qty: 1000.5` is rejected with a registered validation
code.
**Negative regression:** `qty: 1000` still opens.

---

## FMN-14 (Low) — No regression tests for the cure path

`deposit_futures_margin` appears only in
`tests/unit/tools/registry-inventory.test.ts:105`; no test exercises a
successful cure, an over-cash cure, a duplicate cure, a recovered deadline or
the year-boundary window (`enh-futures-settlement-integrity.test.ts` covers the
call → liquidation walk only).

**Fix:** add unit tests for the positive/negative scenarios above to
`tests/unit/engine/enh-futures-settlement-integrity.test.ts`.

**Positive regression:** a cure deposit clears the deadline and restores
`marginCents`.
**Negative regression:** a deposit below the shortfall leaves the deadline in
place.
