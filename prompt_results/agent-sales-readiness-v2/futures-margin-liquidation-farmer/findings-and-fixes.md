# Findings and fixes - futures margin, mark-to-market and liquidation

Ranking: Critical / High / Medium / Low. No runtime probe was authorised; all findings are source-verified unless marked otherwise.

Enhancement pass (source re-verification, no probe): 7 confirmed, 0 corrected, 0 invalidated,
2 new.

## F09-01 - Observation maintenance floor disagrees with enforcement

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/observe-views.ts:901-917` vs `src/farmbench/engine/market-system.ts:1110-1119`, `:1239-1245`
- **Why it matters:** the observation reports `marginCallRisk` from `entryPriceCents * quantityBu * 6%`, while Night uses `mark * quantityBu * 6% * standingFactor` against `marginCents + unrealized`. An agent can be warned (or reassured) wrongly, and `marginAssetCents` is an all-position total repeated per row.
- **Exact fix:** in the futures slice, call `futuresMaintenanceFloorCents(state, position, markCents)` and expose `marginCents` per position; drop the aggregate from each row or rename it `totalMarginAssetCents`.
- **Positive regression:** a position with `mark < entry` shows the same floor as Night enforcement.
- **Negative regression:** a low-standing counterparty must raise the observation floor, not leave it at 6%.

Re-verified: `observe-views.ts:901-905` (floor from `entryPriceCents * quantityBu * 6%`),
`:884`, `:915` (`marginAssetCents` repeated per row), vs `market-system.ts:1110-1119` and
`:1239-1245` (mark-based, standing-aware floor against margin + unrealized) (source-verified).

Fix assessment: Valid as written. It should also address the stale unrealized value (NEW-02).

## F09-02 - Margin-call deadline is not cleared when equity recovers

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/market-system.ts:1241-1245`
- **Why it matters:** after a call, a recovering mark leaves `marginCallDeadlineDay` set. A later dip on or after that day liquidates immediately, without a fresh cure window, even though the position was healthy in between.
- **Exact fix:** when `equity >= floor`, strip `marginCallDeadlineDay` and `marginCallYearIndex` from the position.
- **Positive regression:** breach on day 10 (deadline 13), recovery on day 11, breach on day 12 -> a new deadline of 15, not liquidation.
- **Negative regression:** an unbroken breach still liquidates on day 13.

Re-verified: `market-system.ts:1241-1245` - `if (equity >= floor) continue;` leaves
`marginCallDeadlineDay`/`marginCallYearIndex` untouched (source-verified).

Fix assessment: Valid but incomplete. Improved fix: also normalize the cure deadline across
the year boundary - `clock.day + FUTURES_MARGIN_CURE_DAYS` (`:1257`) can exceed 365 (day 364
-> 367), which is not a valid crop day and makes the position overdue on day 1 of the next
year (`clock.yearIndex !== marginCallYearIndex`) even though one or two cure nights remain.
Store a due year/day pair or wrap the day. Regression: breach on day 364 -> the call is still
curable through day 2 of the next year, not liquidated on day 1.

## F09-03 - Futures maintenance standing uses processor reputation

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/market-system.ts:1116` (`COUNTERPARTY.processor`)
- **Why it matters:** the floor is widened by the processor/buyer score, not a futures broker or clearing counterparty. Buying grain and hedging futures are different relationships, so standing can move the wrong way.
- **Exact fix:** introduce or use a broker/clearing counterparty key and read that reputation; mirror it in the option margin path.
- **Positive regression:** a bad processor rating does not change the futures floor.
- **Negative regression:** a bad broker rating still widens it.

Re-verified: `market-system.ts:1116` reads `COUNTERPARTY.processor`; the same floor feeds the
Night call/liquidation test (source-verified).

Fix assessment: Valid. Note the option margin path (`options.ts:501-520`) applies no standing
factor at all, so "mirror it in the option margin path" only applies if broker standing is
introduced there too.

## F09-04 - No futures commission, clearing fee or margin interest

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/calibrated-finance.ts:31-45` (comment: exchange-traded futures/options out of scope); `src/farmbench/tools/registry/markets.ts:1111-1165`
- **Why it matters:** a round trip is frictionless, which exaggerates carry and hedging economics and interacts with the curve mark inconsistency.
- **Exact fix:** add a futures fee band and charge it on open/close/roll, and (optionally) accrue margin interest.
- **Positive regression:** a same-day round trip has a negative net cash result.
- **Negative regression:** a held hedge still settles principal correctly.

Re-verified: `calibrated-finance.ts:31-45` scopes the fee bands to forward-family contracts;
`registry/markets.ts:1111-1165` posts only the margin pair (source-verified).

Fix assessment: Valid as written; same owner as the curve report's F10-03/F10-06.

## F09-05 - Caller price aliases are silently dropped by futures tools

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/markets.ts:1056-1109`, `:1199-1264`; aliases at `src/farmbench/engine/markets.ts:151-168`
- **Why it matters:** an agent that passes `priceCents` gets no `ignoredArgs` feedback, unlike `open_option`/`settle_option`.
- **Exact fix:** compute `IGNORED_SALE_PRICE_ARGS.filter((k) => input[k] !== undefined)` and return it.
- **Positive regression:** passing `markCents` returns it under `ignoredArgs`.
- **Negative regression:** an ordinary call returns an empty list.

Re-verified: `IGNORED_SALE_PRICE_ARGS` is `markets.ts:156-168`; neither `buy_futures`
(`registry/markets.ts:1056-1109`) nor `close_position` (`:1199-1264`) echoes attempted aliases
(source-verified).

Fix assessment: Valid as written; apply the same echo in `roll_futures`.

## F09-06 - Scripted evidence never reaches maintenance or liquidation

- **Severity:** Low
- **Evidence class:** source-verified (runner source)
- **Location:** `src/farmbench/runner/scripted.ts:1116-1133`
- **Why it matters:** the only committed futures scenario opens and immediately closes; the call/liquidation branches have no end-to-end driver evidence.
- **Exact fix:** add the margin-call/liquidation scenario described in stage 8.
- **Positive regression:** the scenario observes a `MARGIN_CALL` notice then a `MARGIN_LIQUIDATION` notice and balanced ledger.
- **Negative regression:** a fully cured position is not liquidated.

Re-verified: `runner/scripted.ts:1116-1133` opens a long at delivery day 200 and closes it the same day (source-verified).

Fix assessment: Valid as written.

## F09-07 - Margin-call deadline is absent from the observation slice

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/observe-views.ts:883-952`
- **Why it matters:** the deadline exists on the position and in notices, but the compact market slice omits it, so an agent reading only the slice cannot plan the cure.
- **Exact fix:** add `marginCallDeadlineDay`/`marginCallYearIndex` to the futures slice rows.
- **Positive regression:** a called position shows its deadline in the observation.
- **Negative regression:** an uncalled position omits it.

Re-verified: `observe-views.ts:906-921` carries id/crop/side/quantity/entry/mark/unrealized/
margin/marginAsset/risk/expiry/enablingTool but no deadline or call year (source-verified).

Fix assessment: Valid as written.

## Severity counts

Critical 0, High 0, Medium 3, Low 4 (original) -> Critical 0, High 0, Medium 3, Low 6 (enhanced, +NEW-01/NEW-02).

## New findings (enhancement pass)

### NEW-01 - Futures position ids can collide after a close

- **Severity:** Low (identity drift; the second position becomes unaddressable by id)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/markets.ts:1135` (`buy_futures`), `src/farmbench/tools/registry/advanced-systems.ts:1290` (`roll_futures`)
- **Why it matters:** ids are `FUT-<year>-<day>-<positions.length + 1>`. Closing a position shrinks the array, so the next open/roll on the same day reuses a sequence number that a surviving position may still hold (e.g. open 001, 002, 003; close 002; roll 001 -> new id 003). Two positions then share an id, and `close_position`, `deposit_futures_margin` and `roll_futures` all resolve by `find`/`findIndex`, so one of them can never be addressed again.
- **Fix:** allocate the id from a monotonic persisted sequence (or the max existing suffix + 1, like `nextLandEnrollmentSequence`), or use a stable hash of position contents; add an invariant that futures position ids are unique.
- **Regression scenarios:**
  - Positive: after open 001/002/003, close 002, roll 001 -> the rolled position gets 004 and both positions remain addressable.
  - Negative: two positions opened on different days keep their day-stamped ids.

### NEW-02 - Futures observation mixes a live mark with stale unrealized P&L and a wrong enabling tool

- **Severity:** Low (material agent friction)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/observe-views.ts:887-920`
- **Why it matters:** `markCents` is recomputed for the current clock, but `unrealizedCents` prefers `position.unrealizedCents` persisted by the last Night mark (`:894-900`), and `marginCallRisk` (`:916-917`) is derived from that stale value - so one row can show a mark that disagrees with its own unrealized/risk fields. The row also always advertises `enablingTool: 'buy_futures'` (`:920`), even when the position is under a margin call, where the actionable tools are `deposit_futures_margin` or `close_position`.
- **Fix:** always derive `unrealizedCents` from the row's `markCents` (keep the persisted value only as a labelled last-mark field), and set `enablingTool` from state (`deposit_futures_margin` when `marginCallRisk`, else `close_position`/`buy_futures` for an empty book).
- **Regression scenarios:**
  - Positive: after a price move on a new day, `(markCents - entryPriceCents) * quantityBu * direction` equals `unrealizedCents` and the risk flag agrees with `futuresMaintenanceFloorCents`.
  - Negative: a healthy position with no call still points at `buy_futures`.

## Enhancement pass summary

Re-verified against current source on 2026-12-08; no dispatcher probe was run.

| ID | Disposition |
| --- | --- |
| F09-01 | Confirmed (Medium) |
| F09-02 | Confirmed (Medium, fix extended) |
| F09-03 | Confirmed (Medium) |
| F09-04 | Confirmed (Low) |
| F09-05 | Confirmed (Low) |
| F09-06 | Confirmed (Low) |
| F09-07 | Confirmed (Low) |
| NEW-01 | New (Low) |
| NEW-02 | New (Low) |

Counts: 7 confirmed / 0 corrected / 0 invalidated / 2 new.
